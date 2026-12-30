use std::collections::{HashMap, HashSet};
use std::fs;
use std::sync::Arc;

use axum::{
    body::Body,
    http::{header, Request, StatusCode},
};
use http_body_util::BodyExt;
use tempfile::tempdir;
use tokio::sync::{broadcast, Mutex, RwLock};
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

fn make_test_state(tmp: &tempfile::TempDir, music_dir: std::path::PathBuf) -> AppState {
    let data_dir = tmp.path().join("data");
    let cache_dir = tmp.path().join("cache");
    let log_dir = tmp.path().join("logs");
    fs::create_dir_all(&data_dir).unwrap();
    fs::create_dir_all(&cache_dir).unwrap();
    fs::create_dir_all(&log_dir).unwrap();

    let db = Arc::new(Database::open(&data_dir).unwrap());
    let (download_tx, _download_rx) = spawn_download_worker();
    let (global_tx, _) = broadcast::channel(16);
    let thumbnail_cache = Arc::new(Mutex::new(ThumbnailCache::new(&cache_dir, 20)));

    let config = AppConfig {
        host: "127.0.0.1".to_string(),
        port: 8989,
        data_dir,
        cache_dir,
        primary_music_dir: music_dir,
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

    AppState {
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
    }
}

#[tokio::test]
async fn test_streaming_track_with_range_requests_and_no_compression() {
    let tmp = tempdir().expect("create temp dir");
    let music_dir = tmp.path().join("music");
    fs::create_dir_all(&music_dir).unwrap();

    // Create dummy mp3 file with 16384 bytes
    let sample_mp3 = music_dir.join("test_song.mp3");
    let mut dummy_bytes = Vec::with_capacity(16384);
    for i in 0..16384 {
        dummy_bytes.push((i % 256) as u8);
    }
    fs::write(&sample_mp3, &dummy_bytes).unwrap();

    let app_state = make_test_state(&tmp, music_dir);
    let track = Track {
        id: "test_song_123".to_string(),
        youtube_id: "test_song_123".to_string(),
        title: "Test Song".to_string(),
        artist: "Test Artist".to_string(),
        duration_sec: 120,
        thumbnail_url: "".to_string(),
        file_path: sample_mp3.clone(),
        added_by: "system".to_string(),
        added_at_ms: 1000,
    };
    app_state.db.save_track(&track).unwrap();

    let app = build_router(app_state);

    // 1. Test full stream with Accept-Encoding: gzip, br (must NOT compress audio stream)
    let req = Request::builder()
        .uri("/api/v1/stream/test_song_123")
        .header(header::ACCEPT_ENCODING, "gzip, br")
        .body(Body::empty())
        .unwrap();

    let response = app.clone().oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    assert!(
        response.headers().get(header::CONTENT_ENCODING).is_none(),
        "Audio stream must never be gzip/brotli compressed"
    );
    assert_eq!(
        response.headers().get(header::CONTENT_TYPE).unwrap(),
        "audio/mpeg"
    );
    assert_eq!(
        response.headers().get(header::ACCEPT_RANGES).unwrap(),
        "bytes"
    );
    assert_eq!(
        response.headers().get(header::CONTENT_LENGTH).unwrap(),
        "16384"
    );
    assert_eq!(
        response.headers().get(header::CACHE_CONTROL).unwrap(),
        "private, max-age=3600"
    );

    let body_bytes = response.into_body().collect().await.unwrap().to_bytes();
    assert_eq!(body_bytes.len(), 16384);
    assert_eq!(&body_bytes[..], &dummy_bytes[..]);

    // 2. Test Range request: bytes=0-1023 (Status 206 Partial Content)
    let req_range = Request::builder()
        .uri("/api/v1/stream/test_song_123")
        .header(header::RANGE, "bytes=0-1023")
        .body(Body::empty())
        .unwrap();

    let response_range = app.clone().oneshot(req_range).await.unwrap();
    assert_eq!(response_range.status(), StatusCode::PARTIAL_CONTENT);
    assert_eq!(
        response_range.headers().get(header::CONTENT_RANGE).unwrap(),
        "bytes 0-1023/16384"
    );
    assert_eq!(
        response_range.headers().get(header::CONTENT_LENGTH).unwrap(),
        "1024"
    );
    assert_eq!(
        response_range.headers().get(header::CACHE_CONTROL).unwrap(),
        "private, max-age=3600"
    );

    let range_bytes = response_range.into_body().collect().await.unwrap().to_bytes();
    assert_eq!(range_bytes.len(), 1024);
    assert_eq!(&range_bytes[..], &dummy_bytes[0..1024]);

    // 3. Test suffix Range request: bytes=-500
    let req_suffix = Request::builder()
        .uri("/api/v1/stream/test_song_123")
        .header(header::RANGE, "bytes=-500")
        .body(Body::empty())
        .unwrap();

    let resp_suffix = app.clone().oneshot(req_suffix).await.unwrap();
    assert_eq!(resp_suffix.status(), StatusCode::PARTIAL_CONTENT);
    assert_eq!(
        resp_suffix.headers().get(header::CONTENT_RANGE).unwrap(),
        "bytes 15884-16383/16384"
    );
    let suffix_bytes = resp_suffix.into_body().collect().await.unwrap().to_bytes();
    assert_eq!(suffix_bytes.len(), 500);
    assert_eq!(&suffix_bytes[..], &dummy_bytes[15884..16384]);

    // 4. Test invalid Range request: bytes=99999- (Status 416 Range Not Satisfiable)
    let req_invalid = Request::builder()
        .uri("/api/v1/stream/test_song_123")
        .header(header::RANGE, "bytes=99999-")
        .body(Body::empty())
        .unwrap();

    let resp_invalid = app.clone().oneshot(req_invalid).await.unwrap();
    assert_eq!(resp_invalid.status(), StatusCode::RANGE_NOT_SATISFIABLE);
    assert_eq!(
        resp_invalid.headers().get(header::CONTENT_RANGE).unwrap(),
        "bytes */16384"
    );
}
