use std::collections::{HashMap, HashSet};
use std::fs;
use std::sync::Arc;
use std::time::Duration;

use axum::{
    body::Body,
    http::{header, Method, Request, StatusCode},
};
use http_body_util::BodyExt;
use serde_json::{json, Value};
use tempfile::tempdir;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::{TcpListener, TcpStream};
use tokio::sync::{broadcast, Mutex, RwLock};
use tokio::time::timeout;
use tower::ServiceExt;

use senandung::core::{
    admin::AdminRateLimiter,
    cache::ThumbnailCache,
    db::Database,
    state::{AppState, Track},
};
use senandung::server::build_router;
use senandung::server::downloader::spawn_download_worker;
use senandung::utils::system::AppConfig;

fn make_test_state(tmp: &tempfile::TempDir) -> (AppState, std::path::PathBuf) {
    let music_dir = tmp.path().join("music");
    let data_dir = tmp.path().join("data");
    let cache_dir = tmp.path().join("cache");
    let log_dir = tmp.path().join("logs");
    fs::create_dir_all(&music_dir).unwrap();
    fs::create_dir_all(&data_dir).unwrap();
    fs::create_dir_all(&cache_dir).unwrap();
    fs::create_dir_all(&log_dir).unwrap();

    let db = Arc::new(Database::open(&data_dir).unwrap());
    let (download_tx, _download_rx) = spawn_download_worker();
    let (global_tx, _) = broadcast::channel(32);
    let thumbnail_cache = Arc::new(Mutex::new(ThumbnailCache::new(&cache_dir, 20)));

    let config = AppConfig {
        host: "127.0.0.1".to_string(),
        port: 0,
        data_dir,
        cache_dir,
        primary_music_dir: music_dir.clone(),
        fallback_music_dir: tmp.path().join("fallback"),
        music_dir_explicit: true,
        log_file: false,
        log_dir,
        arch: "X64".to_string(),
        thumb_cache_mb: 20,
        admin_pin_seed: None,
        recovery_question_seed: None,
        recovery_answer_seed: None,
        env_file_used: None,
    };

    let state = AppState {
        config,
        db,
        rooms: Arc::new(RwLock::new(HashMap::new())),
        downloads: Arc::new(RwLock::new(HashMap::new())),
        in_flight_downloads: Arc::new(Mutex::new(HashSet::new())),
        download_tx,
        global_tx,
        thumbnail_cache,
        admin_limiter: Arc::new(Mutex::new(AdminRateLimiter::new())),
    };
    (state, music_dir)
}

async fn send_json(
    app: &axum::Router,
    method: Method,
    uri: &str,
    pin: Option<&str>,
    body: Option<Value>,
) -> (StatusCode, Value) {
    let mut builder = Request::builder().method(method).uri(uri);
    if let Some(p) = pin {
        builder = builder.header("X-Admin-Pin", p);
    }
    let req = if let Some(val) = body {
        builder = builder.header(header::CONTENT_TYPE, "application/json");
        builder.body(Body::from(val.to_string())).unwrap()
    } else {
        builder.body(Body::empty()).unwrap()
    };

    let resp = app.clone().oneshot(req).await.unwrap();
    let status = resp.status();
    let bytes = resp.into_body().collect().await.unwrap().to_bytes();
    let json_val = serde_json::from_slice(&bytes).unwrap_or_else(|_| json!({}));
    (status, json_val)
}

#[tokio::test]
async fn test_admin_pin_lifecycle_rooms_tracks_and_playlists() {
    let tmp = tempdir().unwrap();
    let (state, music_dir) = make_test_state(&tmp);
    state.ensure_default_lobby().await;

    // Seed two tracks on disk & DB
    let file_a = music_dir.join("TrackA.mp3");
    let file_b = music_dir.join("TrackB.mp3");
    fs::write(&file_a, vec![0u8; 4096]).unwrap();
    fs::write(&file_b, vec![0u8; 4096]).unwrap();

    let track_a = Track {
        id: "track_a".to_string(),
        youtube_id: "track_a".to_string(),
        title: "Lagu Pertama".to_string(),
        artist: "Artis A".to_string(),
        duration_sec: 120,
        thumbnail_url: "".to_string(),
        file_path: file_a.clone(),
        added_by: "test".to_string(),
        added_at_ms: 1000,
    };
    let track_b = Track {
        id: "track_b".to_string(),
        youtube_id: "track_b".to_string(),
        title: "Lagu Kedua".to_string(),
        artist: "Artis B".to_string(),
        duration_sec: 140,
        thumbnail_url: "".to_string(),
        file_path: file_b.clone(),
        added_by: "test".to_string(),
        added_at_ms: 2000,
    };
    state.add_track_to_room("Lobby", track_a.clone()).await;
    state.add_track_to_room("Lobby", track_b.clone()).await;

    let app = build_router(state.clone());

    // 1. Before setup: admin status reports configured=false and gated routes return 403
    let (st, val) = send_json(&app, Method::GET, "/api/v1/admin/status", None, None).await;
    assert_eq!(st, StatusCode::OK);
    assert_eq!(val["configured"], false);
    assert_eq!(val["questions"].as_array().unwrap().len(), 5);

    let (st, _) = send_json(
        &app,
        Method::POST,
        "/api/v1/rooms",
        Some("1234"),
        Some(json!({ "room_id": "Studio" })),
    )
    .await;
    assert_eq!(st, StatusCode::FORBIDDEN);

    // 2. Setup initial Admin PIN + security question
    let (st, val) = send_json(
        &app,
        Method::POST,
        "/api/v1/admin/setup",
        None,
        Some(json!({
            "pin": "1234",
            "question_id": "pet",
            "answer": "Kucing Oren"
        })),
    )
    .await;
    assert_eq!(st, StatusCode::OK);
    assert_eq!(val["configured"], true);
    assert_eq!(val["has_recovery"], true);

    // Repeated setup is rejected with 409 Conflict
    let (st, _) = send_json(
        &app,
        Method::POST,
        "/api/v1/admin/setup",
        None,
        Some(json!({
            "pin": "9999",
            "question_id": "pet",
            "answer": "Anjing"
        })),
    )
    .await;
    assert_eq!(st, StatusCode::CONFLICT);

    // 3. Wrong PIN returns 401 and 5 wrong attempts trigger 429 rate-limit
    for _ in 0..5 {
        let (st, _) = send_json(&app, Method::POST, "/api/v1/admin/verify", Some("0000"), None).await;
        assert_eq!(st, StatusCode::UNAUTHORIZED);
    }
    let (st, _) = send_json(&app, Method::POST, "/api/v1/admin/verify", Some("1234"), None).await;
    assert_eq!(st, StatusCode::TOO_MANY_REQUESTS);

    // Clear limiter for remaining tests (or use recovery reset flow!)
    // 4. Forgot Admin PIN via security question (case/whitespace insensitive)
    let (st, _) = send_json(
        &app,
        Method::POST,
        "/api/v1/admin/reset-pin",
        None,
        Some(json!({
            "answer": "  kucing   OREN ",
            "new_pin": "5678"
        })),
    )
    .await;
    assert_eq!(st, StatusCode::OK);

    // reset-pin must clear the pin lockout automatically
    let (st, _) = send_json(&app, Method::POST, "/api/v1/admin/verify", Some("1234"), None).await;
    assert_eq!(st, StatusCode::UNAUTHORIZED);
    let (st, _) = send_json(&app, Method::POST, "/api/v1/admin/verify", Some("5678"), None).await;
    assert_eq!(st, StatusCode::OK);

    // 5. Change PIN via admin/change-pin
    let (st, _) = send_json(
        &app,
        Method::POST,
        "/api/v1/admin/change-pin",
        Some("5678"),
        Some(json!({ "new_pin": "4321" })),
    )
    .await;
    assert_eq!(st, StatusCode::OK);

    // 6. Room Create, List & Delete (Lobby cannot be deleted)
    let (st, _) = send_json(
        &app,
        Method::POST,
        "/api/v1/rooms",
        Some("4321"),
        Some(json!({ "room_id": "Studio" })),
    )
    .await;
    assert_eq!(st, StatusCode::CREATED);

    let (st, rooms_val) = send_json(&app, Method::GET, "/api/v1/rooms", None, None).await;
    assert_eq!(st, StatusCode::OK);
    let rooms = rooms_val["rooms"].as_array().unwrap();
    assert!(rooms.iter().any(|r| r["room_id"] == "Lobby"));
    assert!(rooms.iter().any(|r| r["room_id"] == "Studio"));

    let (st, _) = send_json(&app, Method::DELETE, "/api/v1/rooms/Lobby", Some("4321"), None).await;
    assert_eq!(st, StatusCode::BAD_REQUEST);

    let (st, _) = send_json(&app, Method::DELETE, "/api/v1/rooms/Studio", Some("4321"), None).await;
    assert_eq!(st, StatusCode::OK);

    // 7. Create empty playlist cleanly (public) & delete playlist (Admin PIN required)
    let (st, pl_resp) = send_json(
        &app,
        Method::POST,
        "/api/v1/playlists",
        None,
        Some(json!({ "name": "Santai" })),
    )
    .await;
    assert_eq!(st, StatusCode::OK);
    assert_eq!(pl_resp["created"], true);

    let (st, _) = send_json(
        &app,
        Method::POST,
        "/api/v1/playlists/Santai/tracks",
        None,
        Some(serde_json::to_value(&track_a).unwrap()),
    )
    .await;
    assert_eq!(st, StatusCode::OK);

    let (st, _) = send_json(&app, Method::DELETE, "/api/v1/playlists/Santai", None, None).await;
    assert_eq!(st, StatusCode::UNAUTHORIZED);

    let (st, _) = send_json(
        &app,
        Method::DELETE,
        "/api/v1/playlists/Santai",
        Some("4321"),
        None,
    )
    .await;
    assert_eq!(st, StatusCode::OK);

    // 8. Delete track permanently (Admin PIN required): deletes file, DB, and removes from Lobby
    let (st, _) = send_json(&app, Method::DELETE, "/api/v1/tracks/track_a", None, None).await;
    assert_eq!(st, StatusCode::UNAUTHORIZED);

    let (st, _) = send_json(
        &app,
        Method::DELETE,
        "/api/v1/tracks/track_a",
        Some("4321"),
        None,
    )
    .await;
    assert_eq!(st, StatusCode::OK);
    assert!(!file_a.exists());
    assert!(file_b.exists());
    assert!(state.db.get_track("track_a").unwrap().is_none());

    let lobby = state.get_room_if_exists("Lobby").await.unwrap();
    let lobby_state = lobby.state.read().await;
    assert_eq!(lobby_state.playlist.len(), 1);
    assert_eq!(lobby_state.playlist[0].id, "track_b");
}

// Minimal RFC 6455 WebSocket test helper over TcpStream
async fn connect_ws(addr: std::net::SocketAddr) -> TcpStream {
    let mut stream = TcpStream::connect(addr).await.unwrap();
    let req = format!(
        "GET /ws HTTP/1.1\r\n\
         Host: {}\r\n\
         Upgrade: websocket\r\n\
         Connection: Upgrade\r\n\
         Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\
         Sec-WebSocket-Version: 13\r\n\r\n",
        addr
    );
    stream.write_all(req.as_bytes()).await.unwrap();

    let mut buf = Vec::new();
    let mut byte = [0u8; 1];
    loop {
        stream.read_exact(&mut byte).await.unwrap();
        buf.push(byte[0]);
        if buf.ends_with(b"\r\n\r\n") {
            break;
        }
    }
    let header_str = String::from_utf8_lossy(&buf);
    assert!(header_str.contains("101 Switching Protocols"));
    stream
}

async fn ws_send_text(stream: &mut TcpStream, text: &str) {
    let payload = text.as_bytes();
    let mut frame = Vec::new();
    frame.push(0x81); // FIN + text frame
    let mask_bit = 0x80u8;
    if payload.len() < 126 {
        frame.push(mask_bit | (payload.len() as u8));
    } else {
        frame.push(mask_bit | 126);
        frame.extend_from_slice(&(payload.len() as u16).to_be_bytes());
    }
    let mask = [0x11u8, 0x22, 0x33, 0x44];
    frame.extend_from_slice(&mask);
    for (i, b) in payload.iter().enumerate() {
        frame.push(b ^ mask[i % 4]);
    }
    stream.write_all(&frame).await.unwrap();
}

async fn ws_read_text(stream: &mut TcpStream) -> Option<Value> {
    loop {
        let mut hdr = [0u8; 2];
        let res = timeout(Duration::from_millis(400), stream.read_exact(&mut hdr)).await;
        let Ok(Ok(_)) = res else {
            return None;
        };
        let opcode = hdr[0] & 0x0f;
        let masked = (hdr[1] & 0x80) != 0;
        let mut len = (hdr[1] & 0x7f) as usize;
        if len == 126 {
            let mut ext = [0u8; 2];
            stream.read_exact(&mut ext).await.unwrap();
            len = u16::from_be_bytes(ext) as usize;
        } else if len == 127 {
            let mut ext = [0u8; 8];
            stream.read_exact(&mut ext).await.unwrap();
            len = u64::from_be_bytes(ext) as usize;
        }
        let mut mask_key = [0u8; 4];
        if masked {
            stream.read_exact(&mut mask_key).await.unwrap();
        }
        let mut payload = vec![0u8; len];
        stream.read_exact(&mut payload).await.unwrap();
        if masked {
            for (i, b) in payload.iter_mut().enumerate() {
                *b ^= mask_key[i % 4];
            }
        }
        if opcode == 0x8 {
            return None;
        }
        if opcode == 0x9 {
            // Respond to ping with pong
            let mut pong = vec![0x8A, 0x80, 0, 0, 0, 0];
            let _ = stream.write_all(&pong).await;
            pong.clear();
            continue;
        }
        if opcode == 0x1 {
            let txt = String::from_utf8(payload).unwrap();
            return serde_json::from_str(&txt).ok();
        }
    }
}

#[tokio::test]
async fn test_websocket_solo_isolation_and_room_actions() {
    let tmp = tempdir().unwrap();
    let (state, music_dir) = make_test_state(&tmp);
    state.ensure_default_lobby().await;

    for i in 1..=3 {
        let path = music_dir.join(format!("t{}.mp3", i));
        fs::write(&path, vec![0u8; 2048]).unwrap();
        let t = Track {
            id: format!("t{}", i),
            youtube_id: format!("t{}", i),
            title: format!("Song {}", i),
            artist: "Band".to_string(),
            duration_sec: 100,
            thumbnail_url: "".to_string(),
            file_path: path,
            added_by: "test".to_string(),
            added_at_ms: i as u64,
        };
        state.db.save_track(&t).unwrap();
    }

    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let app = build_router(state.clone());
    tokio::spawn(async move {
        axum::serve(listener, app).await.unwrap();
    });

    // Connect two clients: solo_ws stays in Solo mode; room_ws joins Lobby
    let mut solo_ws = connect_ws(addr).await;
    let mut room_ws = connect_ws(addr).await;

    // 1. Attempting to join nonexistent room must return join_denied
    ws_send_text(
        &mut room_ws,
        &json!({ "action": "join_room", "room_id": "NonExistentRoom" }).to_string(),
    )
    .await;
    let deny = ws_read_text(&mut room_ws).await.unwrap();
    assert_eq!(deny["event"], "join_denied");

    // 2. Join Lobby on room_ws
    ws_send_text(
        &mut room_ws,
        &json!({ "action": "join_room", "room_id": "Lobby", "device_name": "DeviceA" }).to_string(),
    )
    .await;
    let snap = ws_read_text(&mut room_ws).await.unwrap();
    assert_eq!(snap["event"], "room_state_snapshot");
    let _users_ev = ws_read_text(&mut room_ws).await.unwrap();

    // 3. Add tracks via WS add_track
    for tid in ["t1", "t2", "t3"] {
        ws_send_text(
            &mut room_ws,
            &json!({ "action": "add_track", "track_id": tid }).to_string(),
        )
        .await;
        let ev = ws_read_text(&mut room_ws).await.unwrap();
        assert_eq!(ev["event"], "playlist_delta");
        assert_eq!(ev["data"]["delta"]["type"], "added");
    }

    // Verify solo_ws received ZERO Lobby broadcasts!
    assert!(
        ws_read_text(&mut solo_ws).await.is_none(),
        "Solo WS client must never receive Lobby broadcasts before joining"
    );

    // 4. Select track index 2 ("t3") -> prev_track -> wraps cleanly; reorder & remove preserve active index
    ws_send_text(
        &mut room_ws,
        &json!({ "action": "select_track", "track_index": 2 }).to_string(),
    )
    .await;
    let play_ev = ws_read_text(&mut room_ws).await.unwrap();
    assert_eq!(play_ev["data"]["current_track_index"], 2);

    ws_send_text(&mut room_ws, &json!({ "action": "prev_track" }).to_string()).await;
    let prev_ev = ws_read_text(&mut room_ws).await.unwrap();
    assert_eq!(prev_ev["data"]["current_track_index"], 1); // Active is "t2"

    // Remove track before active ("t1" at index 0) -> active index must shift from 1 to 0!
    ws_send_text(
        &mut room_ws,
        &json!({ "action": "remove_track", "track_id": "t1" }).to_string(),
    )
    .await;
    let rem_ev = ws_read_text(&mut room_ws).await.unwrap();
    assert_eq!(rem_ev["event"], "playlist_delta");
    assert_eq!(rem_ev["data"]["current_track_index"], 0);

    // Reorder index 1 -> 0 while index 0 is active -> active index must shift from 0 to 1!
    ws_send_text(
        &mut room_ws,
        &json!({ "action": "reorder_playlist", "from_index": 1, "to_index": 0 }).to_string(),
    )
    .await;
    let reord_ev = ws_read_text(&mut room_ws).await.unwrap();
    assert_eq!(reord_ev["data"]["current_track_index"], 1);

    // Connect second room client to verify LeaveRoom & post-leave isolation
    let mut room_ws_2 = connect_ws(addr).await;
    ws_send_text(
        &mut room_ws_2,
        &json!({ "action": "join_room", "room_id": "Lobby", "device_name": "DeviceB" }).to_string(),
    )
    .await;
    let snap2 = ws_read_text(&mut room_ws_2).await.unwrap();
    assert_eq!(snap2["event"], "room_state_snapshot");
    let joined_users = ws_read_text(&mut room_ws_2).await.unwrap();
    assert_eq!(joined_users["event"], "users_updated");
    assert_eq!(joined_users["data"]["connected_users"].as_array().unwrap().len(), 2);
    // Drain UsersUpdated on room_ws as well
    let _ = ws_read_text(&mut room_ws).await;

    // Leave room on room_ws: room_ws_2 sees count drop to 1, and room_ws can no longer control Lobby
    ws_send_text(&mut room_ws, &json!({ "action": "leave_room" }).to_string()).await;
    let left_users = ws_read_text(&mut room_ws_2).await.unwrap();
    assert_eq!(left_users["event"], "users_updated");
    assert_eq!(left_users["data"]["connected_users"].as_array().unwrap().len(), 1);

    ws_send_text(&mut room_ws, &json!({ "action": "next_track" }).to_string()).await;
    assert!(
        ws_read_text(&mut room_ws_2).await.is_none(),
        "Room actions sent after leave_room must be ignored"
    );
}

async fn send_raw_http_close(addr: std::net::SocketAddr, request: &str) -> String {
    let mut stream = TcpStream::connect(addr).await.unwrap();
    stream.write_all(request.as_bytes()).await.unwrap();
    let mut buf = Vec::new();
    stream.read_to_end(&mut buf).await.unwrap();
    String::from_utf8_lossy(&buf).to_string()
}

#[tokio::test]
async fn test_real_tcp_http_rest_and_stream_no_403() {
    let tmp = tempdir().unwrap();
    let (state, music_dir) = make_test_state(&tmp);
    state.ensure_default_lobby().await;

    let wav_path = music_dir.join("sample.wav");
    fs::write(&wav_path, vec![0x55u8; 256]).unwrap();
    state
        .db
        .save_track(&Track {
            id: "t1".to_string(),
            youtube_id: "t1".to_string(),
            title: "Sample".to_string(),
            artist: "Artis".to_string(),
            duration_sec: 3,
            thumbnail_url: "".to_string(),
            file_path: wav_path,
            added_by: "test".to_string(),
            added_at_ms: 1,
        })
        .unwrap();

    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let app = build_router(state);
    tokio::spawn(async move {
        axum::serve(listener, app).await.unwrap();
    });

    let status_resp = send_raw_http_close(
        addr,
        &format!(
            "GET /api/v1/admin/status HTTP/1.1\r\nHost: {}\r\nConnection: close\r\n\r\n",
            addr
        ),
    )
    .await;
    assert!(status_resp.starts_with("HTTP/1.1 200 OK"), "{}", status_resp);
    assert!(status_resp.contains("\"pet\""));

    let setup_body = r#"{"pin":"1234","question_id":"pet","answer":"Kucing Oren"}"#;
    let setup_resp = send_raw_http_close(
        addr,
        &format!(
            "POST /api/v1/admin/setup HTTP/1.1\r\nHost: {}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
            addr,
            setup_body.len(),
            setup_body
        ),
    )
    .await;
    assert!(setup_resp.starts_with("HTTP/1.1 200 OK"), "{}", setup_resp);

    let rooms_resp = send_raw_http_close(
        addr,
        &format!(
            "GET /api/v1/rooms HTTP/1.1\r\nHost: {}\r\nConnection: close\r\n\r\n",
            addr
        ),
    )
    .await;
    assert!(rooms_resp.starts_with("HTTP/1.1 200 OK"), "{}", rooms_resp);
    assert!(rooms_resp.contains("\"Lobby\""));

    let playlists_resp = send_raw_http_close(
        addr,
        &format!(
            "GET /api/v1/playlists HTTP/1.1\r\nHost: {}\r\nConnection: close\r\n\r\n",
            addr
        ),
    )
    .await;
    assert!(
        playlists_resp.starts_with("HTTP/1.1 200 OK"),
        "{}",
        playlists_resp
    );

    let stream_resp = send_raw_http_close(
        addr,
        &format!(
            "GET /api/v1/stream/t1 HTTP/1.1\r\nHost: {}\r\nRange: bytes=0-63\r\nConnection: close\r\n\r\n",
            addr
        ),
    )
    .await;
    assert!(
        stream_resp.starts_with("HTTP/1.1 206 Partial Content"),
        "{}",
        stream_resp
    );
}

#[tokio::test]
async fn test_room_shuffle_and_repeat_modes_ws() {
    let tmp = tempdir().unwrap();
    let (state, music_dir) = make_test_state(&tmp);
    state.ensure_default_lobby().await;

    for i in 1..=3 {
        let path = music_dir.join(format!("m{}.mp3", i));
        fs::write(&path, vec![0u8; 1024]).unwrap();
        let t = Track {
            id: format!("m{}", i),
            youtube_id: format!("m{}", i),
            title: format!("Track {}", i),
            artist: "Artis".to_string(),
            duration_sec: 90,
            thumbnail_url: "".to_string(),
            file_path: path,
            added_by: "test".to_string(),
            added_at_ms: i as u64,
        };
        state.add_track_to_room("Lobby", t).await;
    }

    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let app = build_router(state.clone());
    tokio::spawn(async move {
        axum::serve(listener, app).await.unwrap();
    });

    let mut ws1 = connect_ws(addr).await;
    ws_send_text(
        &mut ws1,
        &json!({ "action": "join_room", "room_id": "Lobby", "device_name": "Dev1" }).to_string(),
    )
    .await;
    let snap = ws_read_text(&mut ws1).await.unwrap();
    assert_eq!(snap["event"], "room_state_snapshot");
    assert_eq!(snap["data"]["shuffle_enabled"], false);
    assert_eq!(snap["data"]["repeat_mode"], "off");
    let _users = ws_read_text(&mut ws1).await.unwrap();

    // 1. Set shuffle=true, repeat_mode="one" -> broadcasts playback_mode_updated and persists in DB
    ws_send_text(
        &mut ws1,
        &json!({ "action": "set_playback_mode", "shuffle_enabled": true, "repeat_mode": "one" })
            .to_string(),
    )
    .await;
    let mode_ev = ws_read_text(&mut ws1).await.unwrap();
    assert_eq!(mode_ev["event"], "playback_mode_updated");
    assert_eq!(mode_ev["data"]["shuffle_enabled"], true);
    assert_eq!(mode_ev["data"]["repeat_mode"], "one");

    // Verify new joiner snapshot receives persisted modes
    let mut ws2 = connect_ws(addr).await;
    ws_send_text(
        &mut ws2,
        &json!({ "action": "join_room", "room_id": "Lobby", "device_name": "Dev2" }).to_string(),
    )
    .await;
    let snap2 = ws_read_text(&mut ws2).await.unwrap();
    assert_eq!(snap2["event"], "room_state_snapshot");
    assert_eq!(snap2["data"]["shuffle_enabled"], true);
    assert_eq!(snap2["data"]["repeat_mode"], "one");
    let _ = ws_read_text(&mut ws2).await;
    let _ = ws_read_text(&mut ws1).await;

    // 2. TrackEnded under repeat="one" must replay current track index 1
    ws_send_text(
        &mut ws1,
        &json!({ "action": "select_track", "track_index": 1 }).to_string(),
    )
    .await;
    let _ = ws_read_text(&mut ws1).await.unwrap();
    let _ = ws_read_text(&mut ws2).await.unwrap();

    ws_send_text(
        &mut ws1,
        &json!({ "action": "track_ended", "finished_index": 1 }).to_string(),
    )
    .await;
    let repeat_one_ev = ws_read_text(&mut ws1).await.unwrap();
    assert_eq!(repeat_one_ev["event"], "playback_sync");
    assert_eq!(repeat_one_ev["data"]["current_track_index"], 1);
    assert_eq!(repeat_one_ev["data"]["is_playing"], true);
    let _ = ws_read_text(&mut ws2).await.unwrap();

    // 3. Repeat="all", shuffle=false -> TrackEnded at last index (2) wraps to 0
    ws_send_text(
        &mut ws1,
        &json!({ "action": "set_playback_mode", "shuffle_enabled": false, "repeat_mode": "all" })
            .to_string(),
    )
    .await;
    let _ = ws_read_text(&mut ws1).await.unwrap();
    let _ = ws_read_text(&mut ws2).await.unwrap();

    ws_send_text(
        &mut ws1,
        &json!({ "action": "select_track", "track_index": 2 }).to_string(),
    )
    .await;
    let _ = ws_read_text(&mut ws1).await.unwrap();
    let _ = ws_read_text(&mut ws2).await.unwrap();

    ws_send_text(
        &mut ws1,
        &json!({ "action": "track_ended", "finished_index": 2 }).to_string(),
    )
    .await;
    let wrap_ev = ws_read_text(&mut ws1).await.unwrap();
    assert_eq!(wrap_ev["data"]["current_track_index"], 0);
    assert_eq!(wrap_ev["data"]["is_playing"], true);
    let _ = ws_read_text(&mut ws2).await.unwrap();

    // 4. Repeat="off", shuffle=false -> TrackEnded at last index (2) stops playback (is_playing=false)
    ws_send_text(
        &mut ws1,
        &json!({ "action": "set_playback_mode", "shuffle_enabled": false, "repeat_mode": "off" })
            .to_string(),
    )
    .await;
    let _ = ws_read_text(&mut ws1).await.unwrap();
    let _ = ws_read_text(&mut ws2).await.unwrap();

    ws_send_text(
        &mut ws1,
        &json!({ "action": "select_track", "track_index": 2 }).to_string(),
    )
    .await;
    let _ = ws_read_text(&mut ws1).await.unwrap();
    let _ = ws_read_text(&mut ws2).await.unwrap();

    ws_send_text(
        &mut ws1,
        &json!({ "action": "track_ended", "finished_index": 2 }).to_string(),
    )
    .await;
    let stop_ev = ws_read_text(&mut ws1).await.unwrap();
    assert_eq!(stop_ev["data"]["current_track_index"], 2);
    assert_eq!(stop_ev["data"]["is_playing"], false);
    let _ = ws_read_text(&mut ws2).await.unwrap();

    // 5. Shuffle=true -> NextTrack chooses different index and PrevTrack pops back to original index (2)
    ws_send_text(
        &mut ws1,
        &json!({ "action": "set_playback_mode", "shuffle_enabled": true, "repeat_mode": "all" })
            .to_string(),
    )
    .await;
    let _ = ws_read_text(&mut ws1).await.unwrap();
    let _ = ws_read_text(&mut ws2).await.unwrap();

    ws_send_text(&mut ws1, &json!({ "action": "next_track" }).to_string()).await;
    let shuf_next_ev = ws_read_text(&mut ws1).await.unwrap();
    let next_idx = shuf_next_ev["data"]["current_track_index"].as_u64().unwrap();
    assert_ne!(next_idx, 2, "Shuffle next must avoid immediate repeat");
    let _ = ws_read_text(&mut ws2).await.unwrap();

    ws_send_text(&mut ws1, &json!({ "action": "prev_track" }).to_string()).await;
    let shuf_prev_ev = ws_read_text(&mut ws1).await.unwrap();
    assert_eq!(shuf_prev_ev["data"]["current_track_index"], 2);
}


