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
        yt_cookies_file: None,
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
        auth_limiter: Arc::new(Mutex::new(AdminRateLimiter::new())),
        playlist_lock: Arc::new(Mutex::new(())),
        pending_download_rooms: Arc::new(Mutex::new(HashMap::new())),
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

#[tokio::test]
async fn test_ws_remove_active_track_emits_playback_sync_and_stops_when_empty() {
    let tmp = tempdir().unwrap();
    let (state, music_dir) = make_test_state(&tmp);
    state.ensure_default_lobby().await;

    for i in 1..=2 {
        let p = music_dir.join(format!("rm{}.wav", i));
        fs::write(&p, vec![0u8; 512]).unwrap();
        let t = Track {
            id: format!("rm{}", i),
            youtube_id: format!("rm{}", i),
            title: format!("RM {}", i),
            artist: "Tester".to_string(),
            duration_sec: 12,
            thumbnail_url: "".to_string(),
            file_path: p,
            added_by: "test".to_string(),
            added_at_ms: i as u64,
        };
        state.db.save_track(&t).unwrap();
        state.add_track_to_room("Lobby", t).await;
    }

    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let app = build_router(state);
    tokio::spawn(async move {
        axum::serve(listener, app).await.unwrap();
    });

    let mut ws = connect_ws(addr).await;
    ws_send_text(
        &mut ws,
        &json!({ "action": "join_room", "room_id": "Lobby", "device_name": "ClientA" }).to_string(),
    )
    .await;
    let _snap = ws_read_text(&mut ws).await.unwrap();
    let _users = ws_read_text(&mut ws).await.unwrap();

    ws_send_text(&mut ws, &json!({ "action": "select_track", "track_index": 0 }).to_string()).await;
    let play_ev = ws_read_text(&mut ws).await.unwrap();
    assert_eq!(play_ev["event"], "playback_sync");
    assert_eq!(play_ev["data"]["is_playing"], true);

    // Removing active track must emit playlist_delta AND playback_sync with seek 0.0
    ws_send_text(&mut ws, &json!({ "action": "remove_track", "track_id": "rm1" }).to_string()).await;
    let ev1 = ws_read_text(&mut ws).await.unwrap();
    let ev2 = ws_read_text(&mut ws).await.unwrap();
    assert_eq!(ev1["event"], "playlist_delta");
    assert_eq!(ev2["event"], "playback_sync");
    assert_eq!(ev2["data"]["seek_position_sec"], 0.0);

    // Removing final track must stop playback
    ws_send_text(&mut ws, &json!({ "action": "remove_track", "track_id": "rm2" }).to_string()).await;
    let _delta_empty = ws_read_text(&mut ws).await.unwrap();
    let sync_empty = ws_read_text(&mut ws).await.unwrap();
    assert_eq!(sync_empty["event"], "playback_sync");
    assert_eq!(sync_empty["data"]["is_playing"], false);
    assert_eq!(sync_empty["data"]["seek_position_sec"], 0.0);
}

#[tokio::test]
async fn test_remove_track_globally_updates_play_timestamp() {
    let tmp = tempdir().unwrap();
    let (state, music_dir) = make_test_state(&tmp);
    state.ensure_default_lobby().await;

    for i in 1..=2 {
        let p = music_dir.join(format!("g{}.wav", i));
        fs::write(&p, vec![0u8; 256]).unwrap();
        let t = Track {
            id: format!("g{}", i),
            youtube_id: format!("g{}", i),
            title: format!("G {}", i),
            artist: "Artis".to_string(),
            duration_sec: 10,
            thumbnail_url: "".to_string(),
            file_path: p,
            added_by: "test".to_string(),
            added_at_ms: i as u64,
        };
        state.db.save_track(&t).unwrap();
        state.add_track_to_room("Lobby", t).await;
    }

    let handle = state.get_room_if_exists("Lobby").await.unwrap();
    {
        let mut r = handle.state.write().await;
        r.current_track_index = 0;
        r.is_playing = true;
        r.play_timestamp = 12345;
        state.db.save_room_state(&r).unwrap();
    }

    state.remove_track_globally("g1").await;

    let updated = handle.state.read().await;
    assert_eq!(updated.playlist.len(), 1);
    assert_ne!(updated.play_timestamp, 12345, "play_timestamp must be refreshed when active track is removed globally");
    assert_eq!(updated.seek_position_sec, 0.0);
}

#[tokio::test]
async fn test_repeat_one_track_ended_debounce() {
    let tmp = tempdir().unwrap();
    let (state, music_dir) = make_test_state(&tmp);
    state.ensure_default_lobby().await;

    let p = music_dir.join("rep.wav");
    fs::write(&p, vec![0u8; 256]).unwrap();
    let t = Track {
        id: "rep1".to_string(),
        youtube_id: "rep1".to_string(),
        title: "Repeat Track".to_string(),
        artist: "Artis".to_string(),
        duration_sec: 10,
        thumbnail_url: "".to_string(),
        file_path: p,
        added_by: "test".to_string(),
        added_at_ms: 1,
    };
    state.db.save_track(&t).unwrap();
    state.add_track_to_room("Lobby", t).await;

    let handle = state.get_room_if_exists("Lobby").await.unwrap();
    let mut rx = handle.tx.subscribe();
    {
        let mut r = handle.state.write().await;
        r.is_playing = true;
        r.repeat_mode = senandung::core::state::RepeatMode::One;
        r.last_track_ended_ms = 0;
        state.db.save_room_state(&r).unwrap();
    }

    state.handle_room_track_ended("Lobby", 0).await;
    let first = timeout(Duration::from_millis(300), rx.recv()).await;
    assert!(first.is_ok(), "First track_ended must trigger repeat");

    // Immediate duplicate within 2.5s debounce window must be dropped
    state.handle_room_track_ended("Lobby", 0).await;
    let second = timeout(Duration::from_millis(250), rx.recv()).await;
    assert!(second.is_err(), "Duplicate track_ended within debounce window must be suppressed");
}

#[tokio::test]
async fn test_deleted_room_not_resurrected_and_case_insensitive_lobby_rejected() {
    let tmp = tempdir().unwrap();
    let (state, _music_dir) = make_test_state(&tmp);
    state.ensure_default_lobby().await;

    assert!(state.create_room("lobby").await.is_err(), "Case-insensitive 'lobby' must be rejected");
    assert!(state.create_room("Studio").await.is_ok());
    assert!(state.create_room("studio").await.is_err(), "Duplicate case-insensitive room must be rejected");

    assert!(state.delete_room("Studio").await.is_ok());
    assert!(
        state.get_room_if_exists("Studio").await.is_none(),
        "Deleted room must not be resurrected by get_room_if_exists"
    );
    assert!(
        !state.db.room_exists("Studio").unwrap(),
        "Deleted room must be removed from Sled DB"
    );
}

#[tokio::test]
async fn test_playlist_remove_missing_returns_404_and_migrate_requires_pin() {
    let tmp = tempdir().unwrap();
    let (state, _music_dir) = make_test_state(&tmp);
    state.ensure_default_lobby().await;
    let app = build_router(state.clone());

    let del_resp = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::DELETE)
                .uri("/api/v1/playlists/NoSuchPlaylist/tracks/t1")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(del_resp.status(), StatusCode::NOT_FOUND);
    let pls = state.db.load_custom_playlists().unwrap();
    assert!(
        !pls.contains_key("NoSuchPlaylist"),
        "DELETE on non-existent playlist must not create a phantom playlist"
    );

    // Before Admin PIN setup: 403 Forbidden
    let mig_resp_unconf = app
        .clone()
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/v1/migrate-playlists")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(r#"{"Favorit":[]}"#))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(mig_resp_unconf.status(), StatusCode::FORBIDDEN);

    // After Admin PIN setup: missing X-Admin-Pin header returns 401 Unauthorized
    let cfg = senandung::core::admin::AdminConfig::new_with_pin("1234");
    state.db.save_admin_config(&cfg).unwrap();
    let mig_resp = app
        .oneshot(
            Request::builder()
                .method(Method::POST)
                .uri("/api/v1/migrate-playlists")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(r#"{"Favorit":[]}"#))
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(mig_resp.status(), StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn test_thumbnail_fallback_no_store_and_local_lyrics_endpoint() {
    let tmp = tempdir().unwrap();
    let (state, music_dir) = make_test_state(&tmp);
    state.ensure_default_lobby().await;

    let audio_path = music_dir.join("01 - Senja Tenang.wav");
    fs::write(&audio_path, vec![0u8; 256]).unwrap();
    let lrc_path = music_dir.join("01 - Senja Tenang.lrc");
    fs::write(
        &lrc_path,
        "[00:01.00]<00:01.00>Di <00:01.50>ujung <00:02.00>senja\n[00:04.00]Tenang menemani malam\n",
    )
    .unwrap();

    state
        .db
        .save_track(&Track {
            id: "lyr1".to_string(),
            youtube_id: "local_lyr1".to_string(),
            title: "Senja Tenang".to_string(),
            artist: "Senandung Test".to_string(),
            duration_sec: 120,
            thumbnail_url: "".to_string(),
            file_path: audio_path,
            added_by: "test".to_string(),
            added_at_ms: 1,
        })
        .unwrap();

    let app = build_router(state);

    let thumb_resp = app
        .clone()
        .oneshot(
            Request::builder()
                .uri("/api/v1/thumbnail/nonexistent_track_xyz")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(thumb_resp.status(), StatusCode::OK);
    let cc = thumb_resp
        .headers()
        .get(header::CACHE_CONTROL)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");
    assert!(cc.contains("no-store"), "Fallback SVG must use no-store, got: {}", cc);

    let lyr_resp = app
        .oneshot(
            Request::builder()
                .uri("/api/v1/lyrics?track_id=lyr1&sources=local")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(lyr_resp.status(), StatusCode::OK);
    let body_bytes = lyr_resp.into_body().collect().await.unwrap().to_bytes();
    let json_val: Value = serde_json::from_slice(&body_bytes).unwrap();
    assert_eq!(json_val["source_id"], "local");
    assert_eq!(json_val["sync_type"], "word");
    assert_eq!(json_val["lines"].as_array().unwrap().len(), 2);
    assert!(json_val["lines"][0]["words"].as_array().unwrap().len() >= 3);
}

async fn send_json_with_token(
    app: &axum::Router,
    method: Method,
    uri: &str,
    session_token: Option<&str>,
    body: Option<Value>,
) -> (StatusCode, Value) {
    let mut builder = Request::builder().method(method).uri(uri);
    if let Some(tok) = session_token {
        builder = builder.header("X-Session-Token", tok);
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
async fn test_account_auth_legacy_import_registration_lock_and_user_sync() {
    let tmp = tempdir().unwrap();
    let (state, music_dir) = make_test_state(&tmp);
    state.ensure_default_lobby().await;

    let f1 = music_dir.join("song1.mp3");
    let f2 = music_dir.join("song2.mp3");
    fs::write(&f1, vec![0u8; 512]).unwrap();
    fs::write(&f2, vec![0u8; 512]).unwrap();

    let t1 = Track {
        id: "u_t1".to_string(),
        youtube_id: "u_t1".to_string(),
        title: "Track One".to_string(),
        artist: "Artist A".to_string(),
        duration_sec: 180,
        thumbnail_url: "".to_string(),
        file_path: f1.clone(),
        added_by: "test".to_string(),
        added_at_ms: 1,
    };
    let t2 = Track {
        id: "u_t2".to_string(),
        youtube_id: "u_t2".to_string(),
        title: "Track Two".to_string(),
        artist: "Artist B".to_string(),
        duration_sec: 200,
        thumbnail_url: "".to_string(),
        file_path: f2.clone(),
        added_by: "test".to_string(),
        added_at_ms: 2,
    };
    state.db.save_track(&t1).unwrap();
    state.db.save_track(&t2).unwrap();

    // Seed legacy shared playlist before any account registers
    state
        .db
        .save_custom_playlist("Warisan Lama", &[t1.clone()])
        .unwrap();

    let app = build_router(state.clone());

    // Setup Admin PIN for registration toggle and permanent track delete
    let (st, _) = send_json(
        &app,
        Method::POST,
        "/api/v1/admin/setup",
        None,
        Some(json!({ "pin": "4321", "question_id": "pet", "answer": "kucing" })),
    )
    .await;
    assert_eq!(st, StatusCode::OK);

    // 1. Default auth status: registration open, 0 accounts
    let (st, status_json) = send_json(&app, Method::GET, "/api/v1/auth/status", None, None).await;
    assert_eq!(st, StatusCode::OK);
    assert_eq!(status_json["registration_open"], true);
    assert_eq!(status_json["account_count"], 0);

    // 2. First account auto-imports legacy playlist once
    let (st, reg1) = send_json(
        &app,
        Method::POST,
        "/api/v1/auth/register",
        None,
        Some(json!({ "username": "Faisal_1", "pin": "123456" })),
    )
    .await;
    assert_eq!(st, StatusCode::CREATED);
    assert_eq!(reg1["legacy_imported"], true);
    let tok1 = reg1["token"].as_str().unwrap().to_string();

    let (st, pl1) = send_json_with_token(&app, Method::GET, "/api/v1/me/playlists", Some(&tok1), None).await;
    assert_eq!(st, StatusCode::OK);
    assert_eq!(pl1["playlists"]["Warisan Lama"].as_array().unwrap().len(), 1);
    assert_eq!(pl1["playlists"]["Warisan Lama"][0]["id"], "u_t1");

    // 3. Second account does NOT import legacy playlist and stays isolated
    let (st, reg2) = send_json(
        &app,
        Method::POST,
        "/api/v1/auth/register",
        None,
        Some(json!({ "username": "Budi_2", "pin": "654321" })),
    )
    .await;
    assert_eq!(st, StatusCode::CREATED);
    assert_eq!(reg2["legacy_imported"], false);
    let tok2 = reg2["token"].as_str().unwrap().to_string();

    let (st, pl2) = send_json_with_token(&app, Method::GET, "/api/v1/me/playlists", Some(&tok2), None).await;
    assert_eq!(st, StatusCode::OK);
    assert!(pl2["playlists"].get("Warisan Lama").is_none());

    // 4. Per-user playlist CRUD + batch add
    let (st, _) = send_json_with_token(
        &app,
        Method::POST,
        "/api/v1/me/playlists",
        Some(&tok1),
        Some(json!({ "name": "Santai" })),
    )
    .await;
    assert_eq!(st, StatusCode::CREATED);

    let (st, batch_resp) = send_json_with_token(
        &app,
        Method::POST,
        "/api/v1/me/playlists/Santai/tracks/batch",
        Some(&tok1),
        Some(json!({ "track_ids": ["u_t1", "u_t2"] })),
    )
    .await;
    assert_eq!(st, StatusCode::OK);
    assert_eq!(batch_resp["added_count"], 2);
    assert_eq!(batch_resp["playlists"]["Santai"].as_array().unwrap().len(), 2);

    let (st, rem_resp) = send_json_with_token(
        &app,
        Method::DELETE,
        "/api/v1/me/playlists/Santai/tracks/u_t2",
        Some(&tok1),
        None,
    )
    .await;
    assert_eq!(st, StatusCode::OK);
    assert_eq!(rem_resp["playlists"]["Santai"].as_array().unwrap().len(), 1);

    // Re-add u_t2 to history & a playlist to verify permanent delete cleanup
    let (st, _) = send_json_with_token(
        &app,
        Method::POST,
        "/api/v1/me/playlists/Santai/tracks/batch",
        Some(&tok1),
        Some(json!({ "track_ids": ["u_t2"] })),
    )
    .await;
    assert_eq!(st, StatusCode::OK);

    // 5. History push/get/delete
    let (st, _) = send_json_with_token(
        &app,
        Method::POST,
        "/api/v1/me/history",
        Some(&tok1),
        Some(json!({ "track_id": "u_t1" })),
    )
    .await;
    assert_eq!(st, StatusCode::OK);
    let (st, _) = send_json_with_token(
        &app,
        Method::POST,
        "/api/v1/me/history",
        Some(&tok1),
        Some(json!({ "track_id": "u_t2" })),
    )
    .await;
    assert_eq!(st, StatusCode::OK);

    let (st, hist_resp) = send_json_with_token(&app, Method::GET, "/api/v1/me/history", Some(&tok1), None).await;
    assert_eq!(st, StatusCode::OK);
    assert_eq!(hist_resp["history"].as_array().unwrap().len(), 2);

    // 6. Permanent track delete removes u_t2 from user playlists AND user history
    let (st, _) = send_json(
        &app,
        Method::DELETE,
        "/api/v1/tracks/u_t2",
        Some("4321"),
        None,
    )
    .await;
    assert_eq!(st, StatusCode::OK);

    let (st, pl_after) = send_json_with_token(&app, Method::GET, "/api/v1/me/playlists", Some(&tok1), None).await;
    assert_eq!(st, StatusCode::OK);
    let santai_ids: Vec<&str> = pl_after["playlists"]["Santai"]
        .as_array()
        .unwrap()
        .iter()
        .map(|v| v["id"].as_str().unwrap())
        .collect();
    assert_eq!(santai_ids, vec!["u_t1"]);

    let (st, hist_after) = send_json_with_token(&app, Method::GET, "/api/v1/me/history", Some(&tok1), None).await;
    assert_eq!(st, StatusCode::OK);
    assert_eq!(hist_after["history"].as_array().unwrap().len(), 1);
    assert_eq!(hist_after["history"][0]["id"], "u_t1");

    // Delete history & delete playlist
    let (st, hist_cleared) = send_json_with_token(&app, Method::DELETE, "/api/v1/me/history", Some(&tok1), None).await;
    assert_eq!(st, StatusCode::OK);
    assert_eq!(hist_cleared["history"].as_array().unwrap().len(), 0);

    let (st, del_pl) = send_json_with_token(&app, Method::DELETE, "/api/v1/me/playlists/Santai", Some(&tok1), None).await;
    assert_eq!(st, StatusCode::OK);
    assert!(del_pl["playlists"].get("Santai").is_none());

    // 7. Admin locks registration -> new signup returns 403, existing login still 200
    let (st, lock_resp) = send_json(
        &app,
        Method::POST,
        "/api/v1/admin/registration",
        Some("4321"),
        Some(json!({ "registration_open": false })),
    )
    .await;
    assert_eq!(st, StatusCode::OK);
    assert_eq!(lock_resp["registration_open"], false);

    let (st, denied_reg) = send_json(
        &app,
        Method::POST,
        "/api/v1/auth/register",
        None,
        Some(json!({ "username": "Citra_3", "pin": "111222" })),
    )
    .await;
    assert_eq!(st, StatusCode::FORBIDDEN);
    assert!(denied_reg["error"].as_str().is_some());

    let (st, ok_login) = send_json(
        &app,
        Method::POST,
        "/api/v1/auth/login",
        None,
        Some(json!({ "username": "faisal_1", "pin": "123456" })),
    )
    .await;
    assert_eq!(st, StatusCode::OK);
    let tok1_relogin = ok_login["token"].as_str().unwrap().to_string();

    // 8. Logout invalidates token
    let (st, _) = send_json_with_token(&app, Method::POST, "/api/v1/auth/logout", Some(&tok1_relogin), None).await;
    assert_eq!(st, StatusCode::OK);
    let (st, _) = send_json_with_token(&app, Method::GET, "/api/v1/auth/me", Some(&tok1_relogin), None).await;
    assert_eq!(st, StatusCode::UNAUTHORIZED);

    // 9. Wrong PIN returns 401 and repeated failures hit 429 rate limiter
    let mut saw_429 = false;
    for attempt in 0..7 {
        let (st, _) = send_json(
            &app,
            Method::POST,
            "/api/v1/auth/login",
            None,
            Some(json!({ "username": "budi_2", "pin": "000000" })),
        )
        .await;
        if attempt == 0 {
            assert_eq!(st, StatusCode::UNAUTHORIZED);
        }
        if st == StatusCode::TOO_MANY_REQUESTS {
            saw_429 = true;
            break;
        }
    }
    assert!(saw_429, "Expected 429 Too Many Requests after repeated wrong account PIN attempts");
}

#[tokio::test]
async fn test_v353_local_lrc_strips_metadata_and_public_api_no_403() {
    let tmp = tempdir().unwrap();
    let (state, music_dir) = make_test_state(&tmp);
    state.ensure_default_lobby().await;

    let wav_path = music_dir.join("GuyonWaton Official - Pisah (Official Music Video).wav");
    fs::write(&wav_path, vec![0x00u8; 256]).unwrap();
    let lrc_path = music_dir.join("GuyonWaton Official - Pisah (Official Music Video).lrc");
    fs::write(
        &lrc_path,
        "[ti:Pisah (Official Music Video)]\n[ar:GuyonWaton Official]\n[00:01.00]Baris pertama Pisah\n[00:03.00]Baris kedua Pisah\n",
    )
    .unwrap();

    state
        .db
        .save_track(&Track {
            id: "local_pisah_v353".to_string(),
            youtube_id: "local_pisah_v353".to_string(),
            title: "Pisah (Official Music Video)".to_string(),
            artist: "GuyonWaton Official".to_string(),
            duration_sec: 6,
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

    for path in [
        "/api/v1/downloads",
        "/api/v1/rooms",
        "/api/v1/lyrics/status",
    ] {
        let resp = send_raw_http_close(
            addr,
            &format!("GET {} HTTP/1.1\r\nHost: {}\r\nConnection: close\r\n\r\n", path, addr),
        )
        .await;
        assert!(resp.starts_with("HTTP/1.1 200 OK"), "{} -> {}", path, resp);
    }

    let stream_resp = send_raw_http_close(
        addr,
        &format!(
            "GET /api/v1/stream/local_pisah_v353 HTTP/1.1\r\nHost: {}\r\nConnection: close\r\n\r\n",
            addr
        ),
    )
    .await;
    assert!(
        stream_resp.starts_with("HTTP/1.1 200 OK")
            || stream_resp.starts_with("HTTP/1.1 206 Partial Content"),
        "{}",
        stream_resp
    );

    let lyrics_resp = send_raw_http_close(
        addr,
        &format!(
            "GET /api/v1/lyrics?track_id=local_pisah_v353&title=Pisah&artist=GuyonWaton%20Official HTTP/1.1\r\nHost: {}\r\nConnection: close\r\n\r\n",
            addr
        ),
    )
    .await;
    assert!(lyrics_resp.starts_with("HTTP/1.1 200 OK"), "{}", lyrics_resp);
    assert!(lyrics_resp.contains("\"sync_type\":\"line\""), "{}", lyrics_resp);
    assert!(lyrics_resp.contains("Baris pertama Pisah"), "{}", lyrics_resp);
    assert!(lyrics_resp.contains("Baris kedua Pisah"), "{}", lyrics_resp);
    assert!(!lyrics_resp.contains("[ti:"), "metadata [ti:] leaked: {}", lyrics_resp);
    assert!(!lyrics_resp.contains("[ar:"), "metadata [ar:] leaked: {}", lyrics_resp);
}
