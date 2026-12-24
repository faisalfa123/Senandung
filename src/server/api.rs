use std::io::SeekFrom;
use axum::{
    body::Body,
    extract::{Path, Query, State},
    http::{header, HeaderMap, StatusCode},
    response::{IntoResponse, Response},
    Json,
};
use serde::{Deserialize, Serialize};
use tokio::fs::File;
use tokio::io::{AsyncReadExt, AsyncSeekExt};
use tokio_util::io::ReaderStream;
use uuid::Uuid;

use crate::core::admin::{
    validate_pin, validate_recovery, AdminConfig, SecurityQuestion, SECURITY_QUESTIONS,
};
use crate::core::cache::{download_thumbnail_to_disk, sanitize_thumbnail_id};
use crate::core::state::AppState;
use crate::core::sync::current_epoch_ms;
use crate::server::downloader::{search_youtube_async, DownloadJob};
use crate::utils::system::is_path_within_allowed_music_dirs;

/// 8KB chunk size for audio streaming so audio never buffers inside server RAM.
const STREAM_CHUNK_SIZE: usize = 8 * 1024;

#[derive(Debug, Serialize)]
pub struct HealthResponse {
    pub status: &'static str,
    pub version: &'static str,
    pub host: String,
    pub arch: String,
    pub db_path: String,
    pub cache_dir: String,
    pub music_storage_path: String,
    pub music_storage_fallback: bool,
    pub admin_configured: bool,
}

#[derive(Debug, Deserialize)]
pub struct SearchQuery {
    pub q: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct DownloadRequest {
    pub youtube_id: String,
    pub title: Option<String>,
    pub artist: Option<String>,
    pub duration_sec: Option<u64>,
    pub thumbnail_url: Option<String>,
    pub room_id: Option<String>,
    pub requested_by: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct DownloadEnqueueResponse {
    pub task_id: String,
    pub status: String,
    pub room_id: Option<String>,
}

pub async fn health_handler(State(state): State<AppState>) -> impl IntoResponse {
    let cfg = state.config.clone();
    let storage = tokio::task::spawn_blocking(move || cfg.resolve_music_storage())
        .await
        .unwrap_or_else(|_| crate::utils::system::StorageStatus {
            active_path: state.config.fallback_music_dir.clone(),
            is_fallback: true,
            primary_configured: state.config.primary_music_dir.clone(),
        });
    let admin_configured = state
        .db
        .load_admin_config()
        .ok()
        .flatten()
        .is_some();

    Json(HealthResponse {
        status: "ok",
        version: env!("CARGO_PKG_VERSION"),
        host: state.config.host.clone(),
        arch: state.config.arch.clone(),
        db_path: state.db.db_path.to_string_lossy().to_string(),
        cache_dir: state.config.cache_dir.to_string_lossy().to_string(),
        music_storage_path: storage.active_path.to_string_lossy().to_string(),
        music_storage_fallback: storage.is_fallback,
        admin_configured,
    })
}

pub async fn search_handler(
    Query(params): Query<SearchQuery>,
) -> Result<impl IntoResponse, (StatusCode, Json<serde_json::Value>)> {
    let query = params.q.unwrap_or_default();
    if query.trim().is_empty() {
        return Ok(Json(serde_json::json!({ "results": [] })));
    }

    match search_youtube_async(&query).await {
        Ok(results) => Ok(Json(serde_json::json!({ "results": results }))),
        Err(err) => Err((
            StatusCode::BAD_GATEWAY,
            Json(serde_json::json!({
                "error": "Failed to search YouTube via yt-dlp",
                "details": err.to_string()
            })),
        )),
    }
}

pub async fn enqueue_download_handler(
    State(state): State<AppState>,
    Json(req): Json<DownloadRequest>,
) -> Result<impl IntoResponse, (StatusCode, Json<serde_json::Value>)> {
    let yt_id = req.youtube_id.trim().to_string();
    if yt_id.is_empty() {
        return Err((
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({ "error": "youtube_id is required" })),
        ));
    }

    let task_id = Uuid::new_v4().to_string();
    let room_id = req
        .room_id
        .map(|r| r.trim().to_string())
        .filter(|r| !r.is_empty());
    let title = req
        .title
        .filter(|t| !t.trim().is_empty())
        .unwrap_or_else(|| format!("Track {}", yt_id));
    let artist = req
        .artist
        .filter(|a| !a.trim().is_empty())
        .unwrap_or_else(|| "YouTube Music".to_string());
    let requested_by = req
        .requested_by
        .filter(|u| !u.trim().is_empty())
        .unwrap_or_else(|| "Listener".to_string());
    let thumbnail_url = req
        .thumbnail_url
        .filter(|u| !u.trim().is_empty())
        .unwrap_or_else(|| format!("/api/v1/thumbnail/{}", yt_id));

    // Atomic check-and-insert under write lock to prevent TOCTOU duplicate downloads
    let existing_resp = {
        let mut downloads = state.downloads.write().await;
        if let Some(existing) = downloads.values().find(|d| {
            d.youtube_id == yt_id && (d.status == "queued" || d.status == "downloading")
        }) {
            let resp = DownloadEnqueueResponse {
                task_id: existing.task_id.clone(),
                status: existing.status.clone(),
                room_id: room_id.clone().or_else(|| existing.room_id.clone()),
            };
            drop(downloads);
            if let Some(ref rid) = room_id {
                let mut waiting = state.pending_download_rooms.lock().await;
                let list = waiting.entry(yt_id.clone()).or_default();
                if !list.iter().any(|r| r == rid) {
                    list.push(rid.clone());
                }
            }
            Some(resp)
        } else {
            downloads.insert(
                task_id.clone(),
                crate::core::state::DownloadTaskStatus {
                    task_id: task_id.clone(),
                    youtube_id: yt_id.clone(),
                    title: title.clone(),
                    room_id: room_id.clone(),
                    requested_by: requested_by.clone(),
                    status: "queued".to_string(),
                    error: None,
                    progress_detail: Some("Menunggu antrean unduhan server...".to_string()),
                    track: None,
                    updated_at_ms: current_epoch_ms(),
                },
            );
            None
        }
    };

    if let Some(existing) = existing_resp {
        return Ok((StatusCode::OK, Json(existing)));
    }

    if let Some(ref rid) = room_id {
        let mut waiting = state.pending_download_rooms.lock().await;
        let list = waiting.entry(yt_id.clone()).or_default();
        if !list.iter().any(|r| r == rid) {
            list.push(rid.clone());
        }
    }

    let job = DownloadJob {
        task_id: task_id.clone(),
        youtube_id: yt_id.clone(),
        title,
        artist,
        duration_sec: req.duration_sec.unwrap_or(0),
        thumbnail_url,
        room_id: room_id.clone(),
        requested_by,
    };

    if state.download_tx.send(job).await.is_err() {
        let mut downloads = state.downloads.write().await;
        downloads.remove(&task_id);
        drop(downloads);
        let mut waiting = state.pending_download_rooms.lock().await;
        waiting.remove(&yt_id);
        return Err((
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(serde_json::json!({ "error": "Download worker queue is unavailable" })),
        ));
    }

    Ok((
        StatusCode::ACCEPTED,
        Json(DownloadEnqueueResponse {
            task_id,
            status: "queued".to_string(),
            room_id,
        }),
    ))
}

/// Lists active and recent download jobs sorted newest first.
pub async fn list_downloads_handler(State(state): State<AppState>) -> impl IntoResponse {
    let downloads = state.downloads.read().await;
    let mut jobs: Vec<_> = downloads.values().cloned().collect();
    jobs.sort_by(|a, b| b.updated_at_ms.cmp(&a.updated_at_ms));
    Json(jobs)
}

pub async fn download_status_handler(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<impl IntoResponse, (StatusCode, Json<serde_json::Value>)> {
    let downloads = state.downloads.read().await;
    if let Some(status) = downloads.get(&id) {
        Ok(Json(status.clone()))
    } else {
        Err((
            StatusCode::NOT_FOUND,
            Json(serde_json::json!({ "error": "Download task not found" })),
        ))
    }
}

pub async fn list_tracks_handler(State(state): State<AppState>) -> impl IntoResponse {
    let cfg = state.config.clone();
    let db = state.db.clone();
    let tracks = tokio::task::spawn_blocking(move || {
        crate::utils::system::scan_local_music_dirs(&cfg, &db)
    })
    .await
    .unwrap_or_default();
    Json(serde_json::json!({ "tracks": tracks }))
}

/// DELETE /api/v1/tracks/:id (Admin PIN required)
/// Safely deletes audio file from allowed storage dirs, removes DB record, and cleans room/playlist references.
pub async fn delete_track_handler(
    State(state): State<AppState>,
    Path(track_id): Path<String>,
    headers: HeaderMap,
) -> impl IntoResponse {
    if let Err(err_resp) = verify_admin_pin_header(&state, &headers).await {
        return err_resp.into_response();
    }

    let existing = match state.db.get_track(&track_id) {
        Ok(Some(t)) => Some(t),
        _ => state
            .db
            .list_all_tracks()
            .ok()
            .and_then(|all| {
                all.into_iter()
                    .find(|t| t.id == track_id || t.youtube_id == track_id)
            }),
    };

    let Some(track) = existing else {
        return (
            StatusCode::NOT_FOUND,
            Json(serde_json::json!({ "error": "Lagu tidak ditemukan di database." })),
        )
            .into_response();
    };

    let file_path = track.file_path.clone();
    let cfg = state.config.clone();
    let path_check = tokio::task::spawn_blocking(move || {
        if !file_path.exists() {
            return Ok(false);
        }
        if !is_path_within_allowed_music_dirs(&cfg, &file_path) {
            return Err("Path file berada di luar direktori musik yang diizinkan.");
        }
        Ok(true)
    })
    .await
    .unwrap_or(Err("Gagal memvalidasi path file."));

    match path_check {
        Ok(true) => {
            if let Err(e) = tokio::fs::remove_file(&track.file_path).await {
                return (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    Json(serde_json::json!({ "error": format!("Gagal menghapus file: {}", e) })),
                )
                    .into_response();
            }
        }
        Ok(false) => {}
        Err(reason) => {
            return (
                StatusCode::FORBIDDEN,
                Json(serde_json::json!({ "error": reason })),
            )
                .into_response();
        }
    }

    let _ = state.db.delete_track(&track.id);
    let _ = state.db.delete_lyrics_meta(&track.id);
    let _ = state.db.clear_cached_lyrics_for_track(&track.id);
    state.remove_track_globally(&track.id).await;

    (
        StatusCode::OK,
        Json(serde_json::json!({
            "status": "ok",
            "deleted_id": track.id
        })),
    )
        .into_response()
}

/// Streams audio file from disk in 8KB chunks with full HTTP Range support (206 / 416).
pub async fn stream_track_handler(
    State(state): State<AppState>,
    Path(track_id): Path<String>,
    headers: HeaderMap,
) -> Response {
    let raw_trimmed = track_id
        .trim_end_matches(".mp3")
        .trim_end_matches(".flac")
        .trim_end_matches(".m4a")
        .trim_end_matches(".opus")
        .trim_end_matches(".ogg")
        .trim_end_matches(".wav");

    let clean_id: String = raw_trimmed
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_')
        .collect();

    let db_lookup = state.db.clone();
    let raw_key = raw_trimmed.to_string();
    let clean_key = clean_id.clone();
    let found_initial = tokio::task::spawn_blocking(move || {
        let lookup = |id_key: &str| -> Option<std::path::PathBuf> {
            if let Ok(Some(t)) = db_lookup.get_track(id_key) {
                if t.file_path.exists() {
                    return Some(t.file_path);
                }
            }
            if let Ok(all) = db_lookup.list_all_tracks() {
                if let Some(found) = all.into_iter().find(|t| {
                    t.id.eq_ignore_ascii_case(id_key) || t.youtube_id.eq_ignore_ascii_case(id_key)
                }) {
                    if found.file_path.exists() {
                        return Some(found.file_path);
                    }
                }
            }
            None
        };
        lookup(&raw_key).or_else(|| lookup(&clean_key))
    })
    .await
    .ok()
    .flatten();

    let file_path = if let Some(p) = found_initial {
        p
    } else {
        let cfg = state.config.clone();
        let db = state.db.clone();
        let raw_key2 = raw_trimmed.to_string();
        let clean_key2 = clean_id.clone();
        tokio::task::spawn_blocking(move || {
            let _ = crate::utils::system::scan_local_music_dirs(&cfg, &db);
            let lookup = |id_key: &str| -> Option<std::path::PathBuf> {
                if let Ok(Some(t)) = db.get_track(id_key) {
                    if t.file_path.exists() {
                        return Some(t.file_path);
                    }
                }
                if let Ok(all) = db.list_all_tracks() {
                    if let Some(found) = all.into_iter().find(|t| {
                        t.id.eq_ignore_ascii_case(id_key) || t.youtube_id.eq_ignore_ascii_case(id_key)
                    }) {
                        if found.file_path.exists() {
                            return Some(found.file_path);
                        }
                    }
                }
                None
            };
            if let Some(p) = lookup(&raw_key2).or_else(|| lookup(&clean_key2)) {
                p
            } else {
                let storage = cfg.resolve_music_storage();
                let candidate = storage.active_path.join(format!("{}.mp3", clean_key2));
                if candidate.exists() {
                    candidate
                } else {
                    cfg.fallback_music_dir.join(format!("{}.mp3", clean_key2))
                }
            }
        })
        .await
        .unwrap_or_else(|_| state.config.fallback_music_dir.join(format!("{}.mp3", clean_id)))
    };

    let content_type = crate::utils::system::audio_mime_for_path(&file_path);

    let mut file = match File::open(&file_path).await {
        Ok(f) => f,
        Err(_) => {
            return (
                StatusCode::NOT_FOUND,
                Json(serde_json::json!({ "error": "Audio file not found on storage" })),
            )
                .into_response();
        }
    };

    let total_size = match file.metadata().await {
        Ok(m) => m.len(),
        Err(_) => {
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({ "error": "Failed to read audio metadata" })),
            )
                .into_response();
        }
    };

    if total_size == 0 {
        return (StatusCode::NO_CONTENT, Body::empty()).into_response();
    }

    if let Some(range_val) = headers.get(header::RANGE).and_then(|v| v.to_str().ok()) {
        match parse_byte_range(range_val, total_size) {
            Some((start, end)) => {
                if file.seek(SeekFrom::Start(start)).await.is_err() {
                    return range_not_satisfiable_response(total_size);
                }
                let length = end - start + 1;
                let limited = file.take(length);
                let stream = ReaderStream::with_capacity(limited, STREAM_CHUNK_SIZE);
                let content_range = format!("bytes {}-{}/{}", start, end, total_size);

                return Response::builder()
                    .status(StatusCode::PARTIAL_CONTENT)
                    .header(header::CONTENT_TYPE, content_type)
                    .header(header::ACCEPT_RANGES, "bytes")
                    .header(header::CONTENT_LENGTH, length.to_string())
                    .header(header::CONTENT_RANGE, content_range)
                    .body(Body::from_stream(stream))
                    .unwrap_or_else(|_| StatusCode::INTERNAL_SERVER_ERROR.into_response());
            }
            None => {
                return range_not_satisfiable_response(total_size);
            }
        }
    }

    let stream = ReaderStream::with_capacity(file, STREAM_CHUNK_SIZE);
    Response::builder()
        .status(StatusCode::OK)
        .header(header::CONTENT_TYPE, content_type)
        .header(header::ACCEPT_RANGES, "bytes")
        .header(header::CONTENT_LENGTH, total_size.to_string())
        .body(Body::from_stream(stream))
        .unwrap_or_else(|_| StatusCode::INTERNAL_SERVER_ERROR.into_response())
}

fn range_not_satisfiable_response(total_size: u64) -> Response {
    Response::builder()
        .status(StatusCode::RANGE_NOT_SATISFIABLE)
        .header(header::CONTENT_RANGE, format!("bytes */{}", total_size))
        .body(Body::empty())
        .unwrap_or_else(|_| StatusCode::RANGE_NOT_SATISFIABLE.into_response())
}

fn parse_byte_range(header_val: &str, total_size: u64) -> Option<(u64, u64)> {
    let prefix = "bytes=";
    let trimmed = header_val.trim();
    if !trimmed.starts_with(prefix) || total_size == 0 {
        return None;
    }
    let range_part = &trimmed[prefix.len()..];
    if range_part.contains(',') {
        // Multi-range not supported, serve first range cleanly if valid
        return parse_single_range(range_part.split(',').next()?.trim(), total_size);
    }
    parse_single_range(range_part, total_size)
}

fn parse_single_range(range_part: &str, total_size: u64) -> Option<(u64, u64)> {
    let (start_str, end_str) = range_part.split_once('-')?;
    let start_str = start_str.trim();
    let end_str = end_str.trim();

    if start_str.is_empty() {
        // Suffix range: bytes=-N
        let suffix: u64 = end_str.parse().ok()?;
        if suffix == 0 {
            return None;
        }
        let len = suffix.min(total_size);
        let start = total_size - len;
        return Some((start, total_size - 1));
    }

    let start: u64 = start_str.parse().ok()?;
    if start >= total_size {
        return None;
    }
    let end: u64 = if end_str.is_empty() {
        total_size - 1
    } else {
        end_str.parse::<u64>().ok()?.min(total_size - 1)
    };

    if start <= end {
        Some((start, end))
    } else {
        None
    }
}

/// Tier 2 (HTTP Cache Delegation) backed by Tier 3 (LRU Disk Cache) without holding Mutex across curl.
pub async fn thumbnail_handler(
    State(state): State<AppState>,
    Path(id): Path<String>,
    req_headers: HeaderMap,
) -> Response {
    let fallback_svg = || {
        let svg = r##"<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><rect width="160" height="160" fill="#1b1918"/><circle cx="80" cy="80" r="34" stroke="#ff4e43" stroke-width="4" fill="none"/><circle cx="80" cy="80" r="10" fill="#faf7f7"/></svg>"##;
        Response::builder()
            .status(StatusCode::OK)
            .header(header::CONTENT_TYPE, "image/svg+xml")
            .header(header::CACHE_CONTROL, "no-store")
            .body(Body::from(svg))
            .unwrap_or_else(|_| StatusCode::NOT_FOUND.into_response())
    };

    let Some(clean_id) = sanitize_thumbnail_id(&id) else {
        return fallback_svg();
    };

    let (cached_opt, thumb_cache_dir) = {
        let mut cache = state.thumbnail_cache.lock().await;
        (cache.get_cached(&clean_id), cache.cache_dir.clone())
    };

    let entry = if let Some(hit) = cached_opt {
        hit
    } else {
        let cfg = state.config.clone();
        let storage = tokio::task::spawn_blocking(move || cfg.resolve_music_storage())
            .await
            .unwrap_or_else(|_| crate::utils::system::StorageStatus {
                active_path: state.config.fallback_music_dir.clone(),
                is_fallback: true,
                primary_configured: state.config.primary_music_dir.clone(),
            });
        let Ok(disk_path) = download_thumbnail_to_disk(
            &thumb_cache_dir,
            &clean_id,
            &storage.active_path,
            &state.config.fallback_music_dir,
        )
        .await
        else {
            return fallback_svg();
        };

        let mut cache = state.thumbnail_cache.lock().await;
        match cache.record_cached(clean_id, disk_path) {
            Ok(recorded) => recorded,
            Err(_) => return fallback_svg(),
        }
    };

    if let Some(if_none_match) = req_headers
        .get(header::IF_NONE_MATCH)
        .and_then(|v| v.to_str().ok())
    {
        if if_none_match.trim() == entry.etag {
            return Response::builder()
                .status(StatusCode::NOT_MODIFIED)
                .header(header::CACHE_CONTROL, "public, max-age=86400")
                .header(header::ETAG, entry.etag)
                .header(header::LAST_MODIFIED, entry.last_modified_http)
                .body(Body::empty())
                .unwrap_or_else(|_| StatusCode::NOT_MODIFIED.into_response());
        }
    }

    match tokio::fs::read(&entry.path).await {
        Ok(bytes) => Response::builder()
            .status(StatusCode::OK)
            .header(header::CONTENT_TYPE, "image/jpeg")
            .header(header::CACHE_CONTROL, "public, max-age=86400")
            .header(header::ETAG, entry.etag)
            .header(header::LAST_MODIFIED, entry.last_modified_http)
            .body(Body::from(bytes))
            .unwrap_or_else(|_| StatusCode::INTERNAL_SERVER_ERROR.into_response()),
        Err(_) => fallback_svg(),
    }
}

// ============================================================================
// Server-Side Custom Playlist REST API
// ============================================================================

#[derive(Debug, Deserialize)]
pub struct CreatePlaylistRequest {
    pub name: String,
}

fn validate_playlist_name(raw: &str) -> Result<&str, (StatusCode, Json<serde_json::Value>)> {
    let clean = raw.trim();
    if clean.is_empty() || clean == "__init__" || clean.chars().count() > 48 {
        return Err((
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({ "error": "Nama playlist tidak valid (1-48 karakter)." })),
        ));
    }
    Ok(clean)
}

/// GET /api/v1/playlists
pub async fn list_playlists_handler(State(state): State<AppState>) -> impl IntoResponse {
    match state.db.load_custom_playlists() {
        Ok(playlists) => (StatusCode::OK, Json(serde_json::json!({ "playlists": playlists }))),
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(serde_json::json!({ "error": e.to_string() })),
        ),
    }
}

/// POST /api/v1/playlists
pub async fn create_playlist_handler(
    State(state): State<AppState>,
    Json(payload): Json<CreatePlaylistRequest>,
) -> impl IntoResponse {
    let clean = match validate_playlist_name(&payload.name) {
        Ok(name) => name,
        Err(err) => return err,
    };

    let _guard = state.playlist_lock.lock().await;
    match state.db.create_custom_playlist(clean) {
        Ok(created) => {
            let playlists = state.db.load_custom_playlists().unwrap_or_default();
            (
                StatusCode::OK,
                Json(serde_json::json!({
                    "status": "ok",
                    "name": clean,
                    "created": created,
                    "playlists": playlists
                })),
            )
        }
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(serde_json::json!({ "error": e.to_string() })),
        ),
    }
}

/// POST /api/v1/playlists/{name}/tracks
pub async fn add_playlist_track_handler(
    State(state): State<AppState>,
    Path(name): Path<String>,
    Json(track): Json<crate::core::state::Track>,
) -> impl IntoResponse {
    let clean = match validate_playlist_name(&name) {
        Ok(n) => n.to_string(),
        Err(err) => return err,
    };

    let _guard = state.playlist_lock.lock().await;
    let mut playlists = match state.db.load_custom_playlists() {
        Ok(p) => p,
        Err(e) => {
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({ "error": e.to_string() })),
            )
        }
    };

    let list = playlists.entry(clean.clone()).or_insert_with(Vec::new);
    if !list.iter().any(|t| t.id == track.id) {
        list.push(track);
    }

    match state.db.save_custom_playlist(&clean, list) {
        Ok(_) => (
            StatusCode::OK,
            Json(serde_json::json!({ "status": "ok", "playlist": list })),
        ),
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(serde_json::json!({ "error": e.to_string() })),
        ),
    }
}

/// DELETE /api/v1/playlists/{name}/tracks/{track_id}
pub async fn remove_playlist_track_handler(
    State(state): State<AppState>,
    Path((name, track_id)): Path<(String, String)>,
) -> impl IntoResponse {
    let clean = match validate_playlist_name(&name) {
        Ok(n) => n.to_string(),
        Err(err) => return err,
    };

    let _guard = state.playlist_lock.lock().await;
    let mut playlists = match state.db.load_custom_playlists() {
        Ok(p) => p,
        Err(e) => {
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({ "error": e.to_string() })),
            )
        }
    };

    let Some(list) = playlists.get_mut(&clean) else {
        return (
            StatusCode::NOT_FOUND,
            Json(serde_json::json!({ "error": "Playlist tidak ditemukan." })),
        );
    };
    list.retain(|t| t.id != track_id);

    match state.db.save_custom_playlist(&clean, list) {
        Ok(_) => (
            StatusCode::OK,
            Json(serde_json::json!({ "status": "ok", "playlist": list })),
        ),
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(serde_json::json!({ "error": e.to_string() })),
        ),
    }
}

/// DELETE /api/v1/playlists/{name} (Admin PIN required)
pub async fn delete_playlist_handler(
    State(state): State<AppState>,
    Path(name): Path<String>,
    headers: HeaderMap,
) -> impl IntoResponse {
    if let Err(err_resp) = verify_admin_pin_header(&state, &headers).await {
        return err_resp.into_response();
    }

    let _guard = state.playlist_lock.lock().await;
    if name == "Favorit" {
        let _ = state.db.save_custom_playlist("Favorit", &[]);
        return (
            StatusCode::OK,
            Json(serde_json::json!({ "status": "ok", "cleared": true })),
        )
            .into_response();
    }

    match state.db.delete_custom_playlist(&name) {
        Ok(deleted) => (
            StatusCode::OK,
            Json(serde_json::json!({ "status": "ok", "deleted": deleted })),
        )
            .into_response(),
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(serde_json::json!({ "error": e.to_string() })),
        )
            .into_response(),
    }
}

/// POST /api/v1/migrate-playlists (Admin PIN protected when configured)
pub async fn migrate_playlists_handler(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<std::collections::HashMap<String, Vec<crate::core::state::Track>>>,
) -> impl IntoResponse {
    if let Err(err_resp) = verify_admin_pin_header(&state, &headers).await {
        return err_resp.into_response();
    }

    let _guard = state.playlist_lock.lock().await;
    let mut imported = 0;
    for (name, tracks) in payload {
        if let Ok(clean) = validate_playlist_name(&name) {
            if state.db.save_custom_playlist(clean, &tracks).is_ok() {
                imported += 1;
            }
        }
    }
    (
        StatusCode::OK,
        Json(serde_json::json!({ "status": "ok", "imported_count": imported })),
    )
        .into_response()
}

// ============================================================================
// Live Room Management REST API (Listing is public; Create/Delete Admin PIN)
// ============================================================================

#[derive(Debug, Deserialize)]
pub struct CreateRoomRequest {
    pub room_id: String,
}

/// GET /api/v1/rooms
pub async fn list_rooms_handler(State(state): State<AppState>) -> impl IntoResponse {
    let rooms = state.list_rooms_summary().await;
    Json(serde_json::json!({ "rooms": rooms }))
}

/// POST /api/v1/rooms (Admin PIN required)
pub async fn create_room_handler(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<CreateRoomRequest>,
) -> impl IntoResponse {
    if let Err(err_resp) = verify_admin_pin_header(&state, &headers).await {
        return err_resp.into_response();
    }

    match state.create_room(&payload.room_id).await {
        Ok(handle) => {
            let room_id = handle.state.read().await.room_id.clone();
            (
                StatusCode::CREATED,
                Json(serde_json::json!({ "status": "ok", "room_id": room_id })),
            )
                .into_response()
        }
        Err(msg) => (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({ "error": msg })),
        )
            .into_response(),
    }
}

/// DELETE /api/v1/rooms/:id (Admin PIN required)
pub async fn delete_room_handler(
    State(state): State<AppState>,
    Path(room_id): Path<String>,
    headers: HeaderMap,
) -> impl IntoResponse {
    if let Err(err_resp) = verify_admin_pin_header(&state, &headers).await {
        return err_resp.into_response();
    }

    match state.delete_room(&room_id).await {
        Ok(deleted) => (
            StatusCode::OK,
            Json(serde_json::json!({ "status": "ok", "deleted": deleted, "room_id": room_id })),
        )
            .into_response(),
        Err(msg) => (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({ "error": msg })),
        )
            .into_response(),
    }
}

// ============================================================================
// Admin PIN & Security Question Recovery REST API (Stateless X-Admin-Pin)
// ============================================================================

pub async fn verify_admin_pin_header(
    state: &AppState,
    headers: &HeaderMap,
) -> Result<AdminConfig, (StatusCode, Json<serde_json::Value>)> {
    let cfg = match state.db.load_admin_config() {
        Ok(Some(c)) => c,
        Ok(None) => {
            return Err((
                StatusCode::FORBIDDEN,
                Json(serde_json::json!({
                    "error": "Admin PIN belum dikonfigurasi. Lakukan setup Admin terlebih dahulu."
                })),
            ))
        }
        Err(e) => {
            return Err((
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({ "error": e.to_string() })),
            ))
        }
    };

    let now_ms = current_epoch_ms();
    {
        let mut limiter = state.admin_limiter.lock().await;
        if let Err(wait_sec) = limiter.check_allowed("pin", now_ms) {
            return Err((
                StatusCode::TOO_MANY_REQUESTS,
                Json(serde_json::json!({
                    "error": format!("Terlalu banyak percobaan PIN salah. Tunggu {} detik.", wait_sec),
                    "retry_after_sec": wait_sec
                })),
            ));
        }
    }

    let supplied = headers
        .get("x-admin-pin")
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");

    if supplied.trim().is_empty() || !cfg.verify_pin(supplied) {
        let mut limiter = state.admin_limiter.lock().await;
        limiter.record_failure("pin", now_ms);
        return Err((
            StatusCode::UNAUTHORIZED,
            Json(serde_json::json!({ "error": "Admin PIN salah atau belum dimasukkan." })),
        ));
    }

    let mut limiter = state.admin_limiter.lock().await;
    limiter.record_success("pin");
    Ok(cfg)
}

#[derive(Debug, Serialize)]
pub struct AdminStatusResponse {
    pub configured: bool,
    pub has_recovery: bool,
    pub recovery_question_id: Option<String>,
    pub recovery_question_text: Option<&'static str>,
    pub questions: &'static [SecurityQuestion],
}

/// GET /api/v1/admin/status
pub async fn admin_status_handler(State(state): State<AppState>) -> impl IntoResponse {
    let cfg = state.db.load_admin_config().ok().flatten();
    match cfg {
        Some(c) => Json(AdminStatusResponse {
            configured: true,
            has_recovery: c.has_recovery(),
            recovery_question_id: c.recovery_question_id.clone(),
            recovery_question_text: c.recovery_question_text(),
            questions: SECURITY_QUESTIONS,
        }),
        None => Json(AdminStatusResponse {
            configured: false,
            has_recovery: false,
            recovery_question_id: None,
            recovery_question_text: None,
            questions: SECURITY_QUESTIONS,
        }),
    }
}

#[derive(Debug, Deserialize)]
pub struct AdminSetupRequest {
    pub pin: String,
    pub question_id: String,
    pub answer: String,
}

/// POST /api/v1/admin/setup (only works when Admin PIN is not yet configured)
pub async fn admin_setup_handler(
    State(state): State<AppState>,
    Json(payload): Json<AdminSetupRequest>,
) -> impl IntoResponse {
    if matches!(state.db.load_admin_config(), Ok(Some(_))) {
        return (
            StatusCode::CONFLICT,
            Json(serde_json::json!({ "error": "Admin PIN sudah dikonfigurasi sebelumnya." })),
        );
    }

    if let Err(msg) = validate_pin(&payload.pin) {
        return (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({ "error": msg })),
        );
    }
    if let Err(msg) = validate_recovery(&payload.question_id, &payload.answer) {
        return (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({ "error": msg })),
        );
    }

    let mut cfg = AdminConfig::new_with_pin(&payload.pin);
    cfg.set_recovery(&payload.question_id, &payload.answer);

    if let Err(e) = state.db.save_admin_config(&cfg) {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(serde_json::json!({ "error": e.to_string() })),
        );
    }

    (
        StatusCode::OK,
        Json(serde_json::json!({
            "status": "ok",
            "configured": true,
            "has_recovery": true
        })),
    )
}

/// POST /api/v1/admin/verify
pub async fn admin_verify_handler(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> impl IntoResponse {
    match verify_admin_pin_header(&state, &headers).await {
        Ok(cfg) => (
            StatusCode::OK,
            Json(serde_json::json!({
                "status": "ok",
                "verified": true,
                "has_recovery": cfg.has_recovery(),
                "recovery_question_id": cfg.recovery_question_id,
            })),
        ),
        Err(err_resp) => err_resp,
    }
}

#[derive(Debug, Deserialize)]
pub struct AdminRecoverySetupRequest {
    pub question_id: String,
    pub answer: String,
}

/// POST /api/v1/admin/recovery-setup (X-Admin-Pin required)
pub async fn admin_recovery_setup_handler(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<AdminRecoverySetupRequest>,
) -> impl IntoResponse {
    let mut cfg = match verify_admin_pin_header(&state, &headers).await {
        Ok(c) => c,
        Err(err_resp) => return err_resp,
    };

    if let Err(msg) = validate_recovery(&payload.question_id, &payload.answer) {
        return (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({ "error": msg })),
        );
    }

    cfg.set_recovery(&payload.question_id, &payload.answer);
    if let Err(e) = state.db.save_admin_config(&cfg) {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(serde_json::json!({ "error": e.to_string() })),
        );
    }

    (
        StatusCode::OK,
        Json(serde_json::json!({
            "status": "ok",
            "has_recovery": true,
            "recovery_question_id": cfg.recovery_question_id,
            "recovery_question_text": cfg.recovery_question_text(),
        })),
    )
}

#[derive(Debug, Deserialize)]
pub struct AdminChangePinRequest {
    pub new_pin: String,
    pub question_id: Option<String>,
    pub answer: Option<String>,
}

/// POST /api/v1/admin/change-pin (X-Admin-Pin required)
pub async fn admin_change_pin_handler(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<AdminChangePinRequest>,
) -> impl IntoResponse {
    let mut cfg = match verify_admin_pin_header(&state, &headers).await {
        Ok(c) => c,
        Err(err_resp) => return err_resp,
    };

    if let Err(msg) = validate_pin(&payload.new_pin) {
        return (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({ "error": msg })),
        );
    }

    if let (Some(q_id), Some(ans)) = (payload.question_id.as_deref(), payload.answer.as_deref()) {
        if !q_id.trim().is_empty() || !ans.trim().is_empty() {
            if let Err(msg) = validate_recovery(q_id, ans) {
                return (
                    StatusCode::BAD_REQUEST,
                    Json(serde_json::json!({ "error": msg })),
                );
            }
            cfg.set_recovery(q_id, ans);
        }
    }

    cfg.set_pin(&payload.new_pin);
    if let Err(e) = state.db.save_admin_config(&cfg) {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(serde_json::json!({ "error": e.to_string() })),
        );
    }

    (
        StatusCode::OK,
        Json(serde_json::json!({ "status": "ok", "changed": true })),
    )
}

#[derive(Debug, Deserialize)]
pub struct AdminResetPinRequest {
    pub answer: String,
    pub new_pin: String,
}

/// POST /api/v1/admin/reset-pin (Public, rate-limited security question reset)
pub async fn admin_reset_pin_handler(
    State(state): State<AppState>,
    Json(payload): Json<AdminResetPinRequest>,
) -> impl IntoResponse {
    let mut cfg = match state.db.load_admin_config() {
        Ok(Some(c)) => c,
        Ok(None) => {
            return (
                StatusCode::FORBIDDEN,
                Json(serde_json::json!({ "error": "Admin PIN belum dikonfigurasi." })),
            );
        }
        Err(e) => {
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({ "error": e.to_string() })),
            );
        }
    };

    if !cfg.has_recovery() {
        return (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({
                "error": "Pertanyaan keamanan belum diatur. Gunakan perintah 'senandung --reset-admin' di terminal Linux."
            })),
        );
    }

    let now_ms = current_epoch_ms();
    {
        let mut limiter = state.admin_limiter.lock().await;
        if let Err(wait_sec) = limiter.check_allowed("recovery", now_ms) {
            return (
                StatusCode::TOO_MANY_REQUESTS,
                Json(serde_json::json!({
                    "error": format!("Terlalu banyak percobaan jawaban salah. Tunggu {} detik.", wait_sec),
                    "retry_after_sec": wait_sec
                })),
            );
        }
    }

    if !cfg.verify_recovery_answer(&payload.answer) {
        let mut limiter = state.admin_limiter.lock().await;
        limiter.record_failure("recovery", now_ms);
        return (
            StatusCode::UNAUTHORIZED,
            Json(serde_json::json!({ "error": "Jawaban pertanyaan keamanan salah." })),
        );
    }

    if let Err(msg) = validate_pin(&payload.new_pin) {
        return (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({ "error": msg })),
        );
    }

    cfg.set_pin(&payload.new_pin);
    if let Err(e) = state.db.save_admin_config(&cfg) {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(serde_json::json!({ "error": e.to_string() })),
        );
    }

    {
        let mut limiter = state.admin_limiter.lock().await;
        limiter.record_success("recovery");
        limiter.record_success("pin");
    }

    (
        StatusCode::OK,
        Json(serde_json::json!({ "status": "ok", "reset": true })),
    )
}

// ============================================================================
// Multi-Source Synchronized Lyrics, Translation & Romanization API
// ============================================================================

#[derive(Debug, Deserialize)]
pub struct LyricsQuery {
    pub track_id: String,
    pub title: Option<String>,
    pub artist: Option<String>,
    pub duration_sec: Option<u64>,
    pub sources: Option<String>,
    pub source: Option<String>,
    pub refresh: Option<u8>,
}

/// GET /api/v1/lyrics?track_id=...&title=...&artist=...&duration_sec=...&sources=...&source=...
pub async fn get_lyrics_handler(
    State(state): State<AppState>,
    Query(query): Query<LyricsQuery>,
) -> impl IntoResponse {
    let tid = query.track_id.trim();
    if tid.is_empty() {
        return (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({ "error": "track_id wajib diisi." })),
        )
            .into_response();
    }
    let resp = crate::server::lyrics::resolve_lyrics_for_track(
        &state,
        tid,
        query.title.as_deref(),
        query.artist.as_deref(),
        query.duration_sec,
        query.sources.as_deref(),
        query.source.as_deref(),
        query.refresh == Some(1),
    )
    .await;
    (StatusCode::OK, Json(resp)).into_response()
}

/// POST /api/v1/lyrics/translate
pub async fn translate_lyrics_handler(
    State(state): State<AppState>,
    Json(req): Json<crate::server::lyrics::TranslateLyricsRequest>,
) -> impl IntoResponse {
    if req.lines.is_empty() {
        return (
            StatusCode::OK,
            Json(crate::server::lyrics::TranslateLyricsResponse {
                translations: Vec::new(),
                romanizations: Vec::new(),
                provider: "Google Translate".to_string(),
                cached: false,
            }),
        )
            .into_response();
    }
    if req.lines.len() > 250 {
        return (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({ "error": "Maksimal 250 baris lirik per permintaan." })),
        )
            .into_response();
    }
    let resp = crate::server::lyrics::translate_and_romanize_lines(&state, &req).await;
    (StatusCode::OK, Json(resp)).into_response()
}

/// GET /api/v1/lyrics/status
pub async fn lyrics_library_status_handler(State(state): State<AppState>) -> impl IntoResponse {
    let summary = tokio::task::spawn_blocking(move || {
        crate::server::lyrics::get_lyrics_library_summary(&state)
    })
    .await
    .unwrap_or(crate::server::lyrics::LyricsLibrarySummary {
        total: 0,
        has_lyrics: 0,
        no_lyrics: 0,
        pending: 0,
        scanning: crate::server::lyrics::is_backfill_running(),
    });
    (StatusCode::OK, Json(summary)).into_response()
}

#[derive(Debug, Deserialize, Default)]
pub struct BackfillRequest {
    #[serde(default)]
    pub reset_failed: bool,
}

/// POST /api/v1/lyrics/backfill
pub async fn trigger_lyrics_backfill_handler(
    State(state): State<AppState>,
    body: Option<Json<BackfillRequest>>,
) -> impl IntoResponse {
    let reset_failed = body.map(|b| b.reset_failed).unwrap_or(false);
    let started = crate::server::lyrics::trigger_lyrics_backfill(state.clone(), reset_failed);
    let summary = crate::server::lyrics::get_lyrics_library_summary(&state);
    (
        StatusCode::OK,
        Json(serde_json::json!({
            "started": started,
            "summary": summary
        })),
    )
        .into_response()
}
