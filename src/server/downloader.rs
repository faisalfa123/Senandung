use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::time::Duration;
use anyhow::{anyhow, Context, Result};
use serde::{Deserialize, Serialize};
use tokio::process::Command;
use tokio::sync::{mpsc, Mutex, Semaphore};
use tokio::time::timeout;

use crate::core::state::{
    AppState, DownloadTaskStatus, RoomBroadcastEvent, Track,
};
use crate::core::sync::current_epoch_ms;
use crate::logging::safe_log_error;
use crate::utils::system::is_supported_audio_ext;

pub type DownloadSender = mpsc::Sender<DownloadJob>;

const MAX_DOWNLOAD_HISTORY: usize = 50;

#[derive(Debug, Clone)]
pub struct DownloadJob {
    pub task_id: String,
    pub youtube_id: String,
    pub title: String,
    pub artist: String,
    pub duration_sec: u64,
    pub thumbnail_url: String,
    pub room_id: Option<String>,
    pub requested_by: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchResultItem {
    pub youtube_id: String,
    pub title: String,
    pub artist: String,
    pub duration_sec: u64,
    pub duration_label: String,
    pub views_label: String,
    pub thumbnail_url: String,
}

/// Initializes the concurrent background download queue with bounded channel.
pub fn spawn_download_worker() -> (DownloadSender, mpsc::Receiver<DownloadJob>) {
    mpsc::channel::<DownloadJob>(64)
}

/// Runs concurrent download workers bounded to 2 simultaneous jobs to keep CPU low on SBCs.
pub async fn run_download_worker(mut rx: mpsc::Receiver<DownloadJob>, state: AppState) {
    let semaphore = Arc::new(Semaphore::new(2));

    while let Some(job) = rx.recv().await {
        let permit = match semaphore.clone().acquire_owned().await {
            Ok(p) => p,
            Err(_) => break,
        };
        let state_clone = state.clone();

        tokio::spawn(async move {
            process_single_job(&state_clone, job).await;
            drop(permit);
        });
    }
}

struct InFlightGuard {
    set: Arc<Mutex<HashSet<String>>>,
    youtube_id: String,
}

impl InFlightGuard {
    async fn acquire(set: Arc<Mutex<HashSet<String>>>, youtube_id: &str) -> Option<Self> {
        let mut guard = set.lock().await;
        if !guard.insert(youtube_id.to_string()) {
            return None;
        }
        drop(guard);
        Some(Self {
            set,
            youtube_id: youtube_id.to_string(),
        })
    }
}

impl Drop for InFlightGuard {
    fn drop(&mut self) {
        if let Ok(mut guard) = self.set.try_lock() {
            guard.remove(&self.youtube_id);
        } else {
            let set = self.set.clone();
            let id = self.youtube_id.clone();
            tokio::spawn(async move {
                set.lock().await.remove(&id);
            });
        }
    }
}

const MAX_ATTEMPTS_PER_OPTION: u8 = 3;

#[derive(Debug, Clone, Copy)]
pub struct DownloadStrategy {
    pub option_num: u8,
    pub label: &'static str,
    pub player_client: Option<&'static str>,
    pub format_selector: &'static str,
    pub extract_mp3: bool,
    pub timeout_secs: u64,
}

pub const DOWNLOAD_STRATEGIES: [DownloadStrategy; 4] = [
    DownloadStrategy {
        option_num: 1,
        label: "Default Auto",
        player_client: None,
        format_selector: "bestaudio/best",
        extract_mp3: true,
        timeout_secs: 120,
    },
    DownloadStrategy {
        option_num: 2,
        label: "Android VR / TV",
        player_client: Some("android_vr,tv_embedded,tv"),
        format_selector: "bestaudio/best",
        extract_mp3: true,
        timeout_secs: 120,
    },
    DownloadStrategy {
        option_num: 3,
        label: "iOS / MWeb Audio Langsung",
        player_client: Some("ios,mweb,web_safari"),
        format_selector: "bestaudio[ext=m4a]/bestaudio[ext=webm]/bestaudio/best",
        extract_mp3: false,
        timeout_secs: 100,
    },
    DownloadStrategy {
        option_num: 4,
        label: "TV / Embedded Permissive + FFmpeg",
        player_client: Some("tv,web_embedded,default"),
        format_selector: "ba/b/worst[acodec!=none]/best",
        extract_mp3: true,
        timeout_secs: 120,
    },
];

pub fn build_strategy_args(
    strategy: &DownloadStrategy,
    output_template: &str,
    url: &str,
    js_runtime: Option<(&str, &Path)>,
    cookies_file: Option<&Path>,
) -> Vec<String> {
    let mut args: Vec<String> = vec![
        "--force-ipv4".into(),
        "--socket-timeout".into(),
        "15".into(),
        "--retries".into(),
        "2".into(),
        "--no-playlist".into(),
        "--no-warnings".into(),
        "--no-check-certificates".into(),
    ];

    if let Some((rt_name, rt_path)) = js_runtime {
        args.push("--js-runtimes".into());
        args.push(format!("{}:{}", rt_name, rt_path.display()));
        args.push("--remote-components".into());
        args.push("ejs:github".into());
    }

    if let Some(cookies) = cookies_file {
        if cookies.is_file() {
            args.push("--cookies".into());
            args.push(cookies.to_string_lossy().to_string());
        }
    }

    if let Some(client) = strategy.player_client {
        args.push("--extractor-args".into());
        args.push(format!("youtube:player_client={}", client));
    }

    args.push("-f".into());
    args.push(strategy.format_selector.into());

    if strategy.extract_mp3 {
        args.push("-x".into());
        args.push("--audio-format".into());
        args.push("mp3".into());
        args.push("--audio-quality".into());
        args.push("128K".into());
    }

    args.push("-o".into());
    args.push(output_template.into());
    args.push(url.into());
    args
}

pub fn format_download_failure_summary(last_stderr: &str, has_js_rt: bool, has_cookies: bool) -> String {
    let trimmed = last_stderr.trim();
    let snippet: String = trimmed.chars().take(240).collect();
    let mut hints: Vec<&str> = Vec::new();
    if trimmed.contains("Requested format is not available") || trimmed.contains("Signature solving failed") || trimmed.contains("n challenge") {
        if !has_js_rt {
            hints.push("pasang JS runtime (deno/node/qjs)");
        }
        hints.push("perbarui yt-dlp (yt-dlp -U)");
    }
    if trimmed.contains("Sign in") || trimmed.contains("bot") || trimmed.contains("403") {
        if !has_cookies {
            hints.push("atur SENANDUNG_COOKIES_FILE");
        }
    }
    let hint_suffix = if hints.is_empty() {
        String::new()
    } else {
        format!(" Saran: {}.", hints.join(", "))
    };
    format!(
        "Seluruh 4 opsi (x3 percobaan) gagal mengunduh audio. Galat terakhir: {}.{}",
        if snippet.is_empty() { "tidak ada detail dari yt-dlp" } else { &snippet },
        hint_suffix
    )
}

async fn drain_waiting_rooms(state: &AppState, youtube_id: &str, primary_room: Option<&str>) -> Vec<String> {
    let mut rooms = state
        .pending_download_rooms
        .lock()
        .await
        .remove(youtube_id)
        .unwrap_or_default();
    if let Some(rid) = primary_room {
        if !rid.trim().is_empty() && !rooms.iter().any(|r| r == rid) {
            rooms.push(rid.to_string());
        }
    }
    rooms
}

async fn process_single_job(state: &AppState, job: DownloadJob) {
    // Check if track already exists in Sled DB
    if let Ok(Some(existing)) = state.db.get_track(&job.youtube_id) {
        if existing.file_path.exists() {
            for rid in drain_waiting_rooms(state, &job.youtube_id, job.room_id.as_deref()).await {
                state.add_track_to_room(&rid, existing.clone()).await;
            }
            update_task_status(state, &job, "completed", None, Some("Sudah tersedia di server".to_string()), Some(existing)).await;
            return;
        }
    }

    let Some(_in_flight) = InFlightGuard::acquire(state.in_flight_downloads.clone(), &job.youtube_id).await else {
        // Another active job handles this youtube_id; do NOT emit a bogus completed event.
        return;
    };

    let storage = {
        let cfg = state.config.clone();
        tokio::task::spawn_blocking(move || cfg.resolve_music_storage())
            .await
            .unwrap_or_else(|_| crate::utils::system::StorageStatus {
                active_path: state.config.fallback_music_dir.clone(),
                is_fallback: true,
                primary_configured: state.config.primary_music_dir.clone(),
            })
    };
    let target_dir = storage.active_path;

    match execute_yt_dlp_download_ladder(state, &job, &target_dir).await {
        Ok(file_path) => {
            let track = Track {
                id: job.youtube_id.clone(),
                youtube_id: job.youtube_id.clone(),
                title: job.title.clone(),
                artist: job.artist.clone(),
                duration_sec: job.duration_sec,
                thumbnail_url: if job.thumbnail_url.starts_with("/api/v1/thumbnail/") {
                    job.thumbnail_url.clone()
                } else {
                    format!("/api/v1/thumbnail/{}", job.youtube_id)
                },
                file_path,
                added_by: job.requested_by.clone(),
                added_at_ms: current_epoch_ms(),
            };

            let _ = state.db.save_track(&track);
            let lyrics_state = state.clone();
            let lyrics_track = track.clone();
            tokio::spawn(async move {
                let _ = crate::server::lyrics::fetch_and_persist_track_lyrics(
                    &lyrics_state,
                    &lyrics_track,
                    2,
                    0,
                )
                .await;
            });
            for rid in drain_waiting_rooms(state, &job.youtube_id, job.room_id.as_deref()).await {
                state.add_track_to_room(&rid, track.clone()).await;
            }
            update_task_status(
                state,
                &job,
                "completed",
                None,
                Some("Selesai diunduh (lirik otomatis diambil)".to_string()),
                Some(track),
            )
            .await;
        }
        Err(e) => {
            let _ = drain_waiting_rooms(state, &job.youtube_id, job.room_id.as_deref()).await;
            let err_msg = e.to_string();
            safe_log_error(
                &format!("All 4 download options x3 failed for {}", job.youtube_id),
                &e,
            );
            update_task_status(
                state,
                &job,
                "failed",
                Some(err_msg),
                Some("Gagal setelah 4 opsi x 3 percobaan".to_string()),
                None,
            )
            .await;
        }
    }
}

async fn update_task_status(
    state: &AppState,
    job: &DownloadJob,
    status: &str,
    error: Option<String>,
    progress_detail: Option<String>,
    track: Option<Track>,
) {
    {
        let mut downloads = state.downloads.write().await;
        downloads.insert(
            job.task_id.clone(),
            DownloadTaskStatus {
                task_id: job.task_id.clone(),
                youtube_id: job.youtube_id.clone(),
                title: job.title.clone(),
                room_id: job.room_id.clone(),
                requested_by: job.requested_by.clone(),
                status: status.to_string(),
                error: error.clone(),
                progress_detail: progress_detail.clone(),
                track: track.clone(),
                updated_at_ms: current_epoch_ms(),
            },
        );
        prune_download_history(&mut downloads);
    }

    let broadcast_msg = error.or(progress_detail);
    let _ = state.global_tx.send(RoomBroadcastEvent::DownloadProgress {
        task_id: job.task_id.clone(),
        youtube_id: job.youtube_id.clone(),
        title: job.title.clone(),
        status: status.to_string(),
        message: broadcast_msg,
        track,
    });
}

fn prune_download_history(downloads: &mut std::collections::HashMap<String, DownloadTaskStatus>) {
    if downloads.len() <= MAX_DOWNLOAD_HISTORY {
        return;
    }
    let mut finished_keys: Vec<(String, u64)> = downloads
        .iter()
        .filter(|(_, v)| v.status == "completed" || v.status == "failed")
        .map(|(k, v)| (k.clone(), v.updated_at_ms))
        .collect();
    finished_keys.sort_by_key(|(_, ts)| *ts);

    let to_remove = downloads.len().saturating_sub(MAX_DOWNLOAD_HISTORY);
    for (k, _) in finished_keys.into_iter().take(to_remove) {
        downloads.remove(&k);
    }
}

fn resolve_yt_dlp_binary() -> String {
    let mut candidates: Vec<PathBuf> = vec![
        PathBuf::from("/usr/local/bin/yt-dlp"),
        PathBuf::from("/usr/bin/yt-dlp"),
    ];
    if let Ok(home) = std::env::var("HOME") {
        if !home.trim().is_empty() {
            candidates.push(PathBuf::from(home).join(".local/bin/yt-dlp"));
        }
    }
    for c in &candidates {
        if c.exists() {
            return c.to_string_lossy().to_string();
        }
    }
    "yt-dlp".to_string()
}

fn build_low_priority_command(bin: &str) -> Command {
    let has_nice = Path::new("/usr/bin/nice").exists();
    let has_ionice = Path::new("/usr/bin/ionice").exists();
    match (has_nice, has_ionice) {
        (true, true) => {
            let mut c = Command::new("/usr/bin/nice");
            c.args(["-n", "19", "/usr/bin/ionice", "-c", "3", bin]);
            c
        }
        (true, false) => {
            let mut c = Command::new("/usr/bin/nice");
            c.args(["-n", "19", bin]);
            c
        }
        _ => Command::new(bin),
    }
}

fn cleanup_partial_downloads(dir: &Path, safe_id: &str) {
    let bracket_tag = format!("[{}]", safe_id);
    if let Ok(entries) = std::fs::read_dir(dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if !path.is_file() {
                continue;
            }
            let Some(fname) = path.file_name().map(|n| n.to_string_lossy().to_string()) else {
                continue;
            };
            let matches_id = fname.starts_with(safe_id) || fname.contains(&bracket_tag);
            let is_partial = fname.ends_with(".part")
                || fname.ends_with(".ytdl")
                || fname.ends_with(".temp")
                || fname.ends_with(".aria2");
            if matches_id && is_partial {
                let _ = std::fs::remove_file(&path);
            }
        }
    }
}

async fn try_extract_audio_from_container(dir: &Path, safe_id: &str) -> Option<PathBuf> {
    let bracket_tag = format!("[{}]", safe_id);
    let entries = std::fs::read_dir(dir).ok()?;
    for entry in entries.flatten() {
        let path = entry.path();
        if !path.is_file() {
            continue;
        }
        let fname = path.file_name()?.to_string_lossy();
        if !(fname.starts_with(safe_id) || fname.contains(&bracket_tag)) {
            continue;
        }
        let ext = path.extension().and_then(|e| e.to_str()).unwrap_or("").to_lowercase();
        if matches!(ext.as_str(), "mp4" | "mkv" | "webm" | "mov") {
            let out_mp3 = path.with_extension("mp3");
            let mut ff = build_low_priority_command("ffmpeg");
            ff.args([
                "-y",
                "-i",
                &path.to_string_lossy(),
                "-vn",
                "-b:a",
                "128k",
                &out_mp3.to_string_lossy(),
            ]);
            if let Ok(Ok(res)) = timeout(Duration::from_secs(90), ff.output()).await {
                if res.status.success() && out_mp3.is_file() {
                    let _ = std::fs::remove_file(&path);
                    return Some(out_mp3);
                }
            }
        }
    }
    None
}

/// Runs a 4-option fallback ladder (3 attempts per option) with auto JS runtime & optional cookies.
async fn execute_yt_dlp_download_ladder(
    state: &AppState,
    job: &DownloadJob,
    target_dir: &Path,
) -> Result<PathBuf> {
    let safe_id: String = job
        .youtube_id
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_')
        .collect();

    if safe_id.is_empty() {
        return Err(anyhow!("ID YouTube tidak valid"));
    }

    if let Some(found) = find_downloaded_audio_by_id(target_dir, &safe_id) {
        return Ok(found);
    }

    let clean_title: String = job
        .title
        .chars()
        .map(|c| {
            if c.is_alphanumeric() || " -_().".contains(c) {
                c
            } else {
                '_'
            }
        })
        .take(64)
        .collect();
    let base_prefix = if clean_title.trim().is_empty() {
        safe_id.clone()
    } else {
        format!("{} [{}]", clean_title.trim(), safe_id)
    };

    let output_template = target_dir
        .join(format!("{}.%(ext)s", base_prefix))
        .to_string_lossy()
        .to_string();
    let url = format!("https://www.youtube.com/watch?v={}", safe_id);
    let yt_bin = resolve_yt_dlp_binary();
    let js_runtime = crate::utils::system::find_js_runtime();
    let cookies_path = state.config.yt_cookies_file.as_deref();
    let has_cookies = cookies_path.map(|p| p.is_file()).unwrap_or(false);

    let mut last_stderr = String::new();

    for strategy in &DOWNLOAD_STRATEGIES {
        for attempt in 1..=MAX_ATTEMPTS_PER_OPTION {
            let progress_label = format!(
                "Opsi {}/4 ({}) · Percobaan {}/{}",
                strategy.option_num, strategy.label, attempt, MAX_ATTEMPTS_PER_OPTION
            );
            update_task_status(
                state,
                job,
                "downloading",
                None,
                Some(progress_label),
                None,
            )
            .await;

            let args = build_strategy_args(
                strategy,
                &output_template,
                &url,
                js_runtime.as_ref().map(|(rt, p)| (*rt, p.as_path())),
                cookies_path,
            );
            let mut cmd = build_low_priority_command(&yt_bin);
            cmd.args(&args);

            match timeout(Duration::from_secs(strategy.timeout_secs), cmd.output()).await {
                Ok(Ok(output)) => {
                    if let Some(found) = find_downloaded_audio_by_id(target_dir, &safe_id) {
                        return Ok(found);
                    }
                    if let Some(extracted) = try_extract_audio_from_container(target_dir, &safe_id).await {
                        return Ok(extracted);
                    }
                    let err_text = String::from_utf8_lossy(&output.stderr).trim().to_string();
                    if !err_text.is_empty() {
                        last_stderr = err_text;
                    } else if !output.status.success() {
                        last_stderr = format!("yt-dlp keluar dengan kode {:?}", output.status.code());
                    }
                }
                Ok(Err(spawn_err)) => {
                    last_stderr = format!("Gagal menjalankan yt-dlp: {}", spawn_err);
                }
                Err(_) => {
                    last_stderr = format!("Timeout setelah {} detik", strategy.timeout_secs);
                }
            }

            cleanup_partial_downloads(target_dir, &safe_id);

            if attempt < MAX_ATTEMPTS_PER_OPTION {
                let delay_secs = u64::from(attempt);
                tokio::time::sleep(Duration::from_secs(delay_secs)).await;
            }
        }
    }

    Err(anyhow!(
        "{}",
        format_download_failure_summary(&last_stderr, js_runtime.is_some(), has_cookies)
    ))
}

fn find_downloaded_audio_by_id(dir: &Path, safe_id: &str) -> Option<PathBuf> {
    let bracket_tag = format!("[{}]", safe_id);
    let entries = std::fs::read_dir(dir).ok()?;
    for entry in entries.flatten() {
        let path = entry.path();
        if !path.is_file() || !is_supported_audio_ext(&path) {
            continue;
        }
        let fname = path.file_name()?.to_string_lossy();
        if fname.starts_with(safe_id) || fname.contains(&bracket_tag) {
            return Some(path);
        }
    }
    None
}

/// Fast YouTube Search (<1 second) via YouTube Innertube JSON API using `curl`,
/// with fallback to `yt-dlp --flat-playlist`.
pub async fn search_youtube_async(query: &str) -> Result<Vec<SearchResultItem>> {
    let trimmed = query.trim();
    if trimmed.is_empty() {
        return Ok(Vec::new());
    }

    if let Ok(results) = search_via_innertube_curl(trimmed).await {
        if !results.is_empty() {
            return Ok(results);
        }
    }

    search_via_yt_dlp_fallback(trimmed).await
}

async fn search_via_innertube_curl(query: &str) -> Result<Vec<SearchResultItem>> {
    let payload = serde_json::json!({
        "context": {
            "client": {
                "clientName": "WEB",
                "clientVersion": "2.20240726.00.00",
                "hl": "id",
                "gl": "ID"
            }
        },
        "query": query
    });
    let payload_str = serde_json::to_string(&payload)?;

    let mut cmd = Command::new("curl");
    cmd.args([
        "-sL",
        "--max-time",
        "8",
        "-X",
        "POST",
        "https://www.youtube.com/youtubei/v1/search?prettyPrint=false",
        "-H",
        "Content-Type: application/json",
        "-H",
        "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "-H",
        "Accept-Language: id-ID,id;q=0.9,en-US;q=0.8",
        "-d",
        &payload_str,
    ]);

    let output = timeout(Duration::from_secs(10), cmd.output())
        .await
        .context("Innertube curl timed out")?
        .context("Failed to spawn curl for Innertube search")?;

    if !output.status.success() {
        return Err(anyhow!("curl Innertube returned non-zero exit code"));
    }

    let root: serde_json::Value = serde_json::from_slice(&output.stdout)
        .context("Failed to parse Innertube JSON response")?;

    parse_innertube_search_json(&root)
}

fn parse_innertube_search_json(root: &serde_json::Value) -> Result<Vec<SearchResultItem>> {
    let mut results = Vec::new();
    let sections = root
        .pointer("/contents/twoColumnSearchResultsRenderer/primaryContents/sectionListRenderer/contents")
        .and_then(|v| v.as_array())
        .ok_or_else(|| anyhow!("Innertube sectionListRenderer not found"))?;

    for sec in sections {
        let Some(items) = sec
            .pointer("/itemSectionRenderer/contents")
            .and_then(|v| v.as_array())
        else {
            continue;
        };

        for item in items {
            let Some(vr) = item.get("videoRenderer") else {
                continue;
            };
            let video_id = vr
                .get("videoId")
                .and_then(|v| v.as_str())
                .unwrap_or_default()
                .to_string();
            if video_id.is_empty() {
                continue;
            }

            let title = vr
                .pointer("/title/runs/0/text")
                .and_then(|v| v.as_str())
                .unwrap_or_default()
                .to_string();
            if title.is_empty() {
                continue;
            }

            let artist = vr
                .pointer("/ownerText/runs/0/text")
                .or_else(|| vr.pointer("/longBylineText/runs/0/text"))
                .and_then(|v| v.as_str())
                .unwrap_or("YouTube Music")
                .to_string();

            let duration_label = vr
                .pointer("/lengthText/simpleText")
                .and_then(|v| v.as_str())
                .unwrap_or("3:30")
                .to_string();
            let duration_sec = parse_duration_str(&duration_label);

            let views_label = vr
                .pointer("/shortViewCountText/simpleText")
                .or_else(|| vr.pointer("/viewCountText/simpleText"))
                .and_then(|v| v.as_str())
                .unwrap_or("YouTube")
                .to_string();

            let thumbnail_url = format!("/api/v1/thumbnail/{}", video_id);

            results.push(SearchResultItem {
                youtube_id: video_id,
                title,
                artist,
                duration_sec,
                duration_label,
                views_label,
                thumbnail_url,
            });

            if results.len() >= 20 {
                return Ok(results);
            }
        }
    }

    Ok(results)
}

fn parse_duration_str(s: &str) -> u64 {
    let parts: Vec<u64> = s
        .split(':')
        .filter_map(|p| p.trim().parse::<u64>().ok())
        .collect();
    match parts.len() {
        3 => parts[0] * 3600 + parts[1] * 60 + parts[2],
        2 => parts[0] * 60 + parts[1],
        1 => parts[0],
        _ => 0,
    }
}

async fn search_via_yt_dlp_fallback(query: &str) -> Result<Vec<SearchResultItem>> {
    let yt_bin = resolve_yt_dlp_binary();
    let search_spec = format!("ytsearch10:{}", query);
    let mut cmd = Command::new(&yt_bin);
    cmd.args([
        "--dump-json",
        "--flat-playlist",
        "--no-warnings",
        "--no-check-certificates",
        &search_spec,
    ]);

    let output = timeout(Duration::from_secs(20), cmd.output())
        .await
        .context("YouTube search fallback timed out")?
        .context("Failed to execute yt-dlp for search")?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(anyhow!("yt-dlp search failed: {}", stderr.trim()));
    }

    let stdout = String::from_utf8_lossy(&output.stdout);
    let mut results = Vec::new();
    for line in stdout.lines() {
        if let Ok(val) = serde_json::from_str::<serde_json::Value>(line) {
            let id = val
                .get("id")
                .and_then(|v| v.as_str())
                .unwrap_or_default()
                .to_string();
            if id.is_empty() {
                continue;
            }
            let title = val
                .get("title")
                .and_then(|v| v.as_str())
                .unwrap_or("Unknown Title")
                .to_string();
            let artist = val
                .get("uploader")
                .or_else(|| val.get("channel"))
                .and_then(|v| v.as_str())
                .unwrap_or("YouTube Music")
                .to_string();
            let duration_sec = val
                .get("duration")
                .and_then(|v| v.as_f64())
                .map(|d| d as u64)
                .unwrap_or(0);
            let m = duration_sec / 60;
            let s = duration_sec % 60;

            results.push(SearchResultItem {
                youtube_id: id.clone(),
                title,
                artist,
                duration_sec,
                duration_label: format!("{}:{:02}", m, s),
                views_label: "YouTube".to_string(),
                thumbnail_url: format!("/api/v1/thumbnail/{}", id),
            });
        }
    }
    Ok(results)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_four_strategies_and_args_builder() {
        assert_eq!(DOWNLOAD_STRATEGIES.len(), 4);
        assert_eq!(MAX_ATTEMPTS_PER_OPTION, 3);

        let rt = Path::new("/usr/local/bin/deno");
        let tmp = tempfile::tempdir().unwrap();
        let cookies = tmp.path().join("cookies.txt");
        std::fs::write(&cookies, "# Netscape HTTP Cookie File\n").unwrap();

        let args1 = build_strategy_args(
            &DOWNLOAD_STRATEGIES[0],
            "/tmp/out.%(ext)s",
            "https://www.youtube.com/watch?v=abc123",
            Some(("deno", rt)),
            Some(&cookies),
        );
        assert!(args1.contains(&"--js-runtimes".to_string()));
        assert!(args1.contains(&"deno:/usr/local/bin/deno".to_string()));
        assert!(args1.contains(&"--cookies".to_string()));
        assert!(args1.contains(&"-x".to_string()));
        assert!(!args1.contains(&"--extractor-args".to_string()));

        let args3 = build_strategy_args(
            &DOWNLOAD_STRATEGIES[2],
            "/tmp/out.%(ext)s",
            "https://www.youtube.com/watch?v=abc123",
            None,
            None,
        );
        assert!(args3.contains(&"youtube:player_client=ios,mweb,web_safari".to_string()));
        assert!(!args3.contains(&"-x".to_string()));
        assert!(!args3.contains(&"--cookies".to_string()));
    }

    #[test]
    fn test_format_download_failure_summary_hints() {
        let msg = format_download_failure_summary(
            "ERROR: [youtube] xyz: Requested format is not available",
            false,
            false,
        );
        assert!(msg.contains("4 opsi (x3 percobaan)"));
        assert!(msg.contains("deno"));
        assert!(msg.contains("yt-dlp -U"));

        let bot_msg = format_download_failure_summary(
            "Sign in to confirm you're not a bot",
            true,
            false,
        );
        assert!(bot_msg.contains("SENANDUNG_COOKIES_FILE"));
    }
}
