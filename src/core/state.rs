use std::collections::{BTreeSet, HashMap, HashSet};
use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;
use std::time::{SystemTime, UNIX_EPOCH};
use serde::{Deserialize, Serialize};
use tokio::sync::{broadcast, Mutex, RwLock};

use crate::core::admin::AdminRateLimiter;
use crate::core::cache::ThumbnailCache;
use crate::core::db::Database;
use crate::core::sync::{current_epoch_ms, target_server_play_timestamp};
use crate::server::downloader::DownloadSender;
use crate::utils::system::AppConfig;

pub const DEFAULT_ROOM_ID: &str = "Lobby";

static RNG_STATE: AtomicU64 = AtomicU64::new(0x9e37_79b9_7f4a_7c15);

pub fn next_pseudo_random_usize(bound: usize) -> usize {
    if bound <= 1 {
        return 0;
    }
    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.subsec_nanos() as u64 ^ (d.as_secs() << 21))
        .unwrap_or(0x517c_c1b7_2722_0a95);
    let prev = RNG_STATE.fetch_add(0x9e37_79b9_7f4a_7c15, Ordering::Relaxed);
    let mut x = prev ^ nanos ^ 0xbf58_476d_1ce4_e5b9;
    x ^= x >> 12;
    x ^= x << 25;
    x ^= x >> 27;
    let out = x.wrapping_mul(0x2545_f491_4f6c_dd1d);
    (out as usize) % bound
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq, Default)]
#[serde(rename_all = "lowercase")]
pub enum RepeatMode {
    #[default]
    Off,
    All,
    One,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Track {
    pub id: String,
    pub youtube_id: String,
    pub title: String,
    pub artist: String,
    pub duration_sec: u64,
    pub thumbnail_url: String,
    pub file_path: PathBuf,
    pub added_by: String,
    pub added_at_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DeviceInfo {
    pub client_id: String,
    pub device_name: String,
    pub arch: String,
    pub joined_at_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RoomState {
    pub room_id: String,
    pub playlist: Vec<Track>,
    pub current_track_index: usize,
    pub is_playing: bool,
    pub play_timestamp: u64,
    pub seek_position_sec: f64,
    pub ntp_offset_ms: i64,
    #[serde(default)]
    pub server_now_ms: u64,
    pub connected_users: Vec<DeviceInfo>,
    #[serde(default)]
    pub shuffle_enabled: bool,
    #[serde(default)]
    pub repeat_mode: RepeatMode,
    #[serde(skip)]
    pub play_history: Vec<usize>,
    #[serde(skip)]
    pub played_in_shuffle: HashSet<usize>,
    #[serde(skip)]
    pub last_track_ended_ms: u64,
}

impl RoomState {
    pub fn new(room_id: &str) -> Self {
        Self {
            room_id: room_id.to_string(),
            playlist: Vec::new(),
            current_track_index: 0,
            is_playing: false,
            play_timestamp: current_epoch_ms(),
            seek_position_sec: 0.0,
            ntp_offset_ms: 0,
            server_now_ms: 0,
            connected_users: Vec::new(),
            shuffle_enabled: false,
            repeat_mode: RepeatMode::Off,
            play_history: Vec::new(),
            played_in_shuffle: HashSet::new(),
            last_track_ended_ms: 0,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RoomSummary {
    pub room_id: String,
    pub listener_count: usize,
    pub track_count: usize,
    pub is_playing: bool,
    pub current_track_title: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", content = "payload")]
pub enum PlaylistDelta {
    #[serde(rename = "added")]
    Added { track: Track },
    #[serde(rename = "removed")]
    Removed { track_id: String },
    #[serde(rename = "reordered")]
    Reordered { track_ids: Vec<String> },
    #[serde(rename = "index_changed")]
    IndexChanged { current_track_index: usize },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "event", content = "data")]
pub enum RoomBroadcastEvent {
    #[serde(rename = "room_state_snapshot")]
    RoomStateSnapshot(RoomState),
    #[serde(rename = "playlist_updated")]
    PlaylistUpdated {
        room_id: String,
        playlist: Vec<Track>,
        current_track_index: usize,
    },
    #[serde(rename = "playlist_delta")]
    PlaylistDeltaUpdated {
        room_id: String,
        delta: PlaylistDelta,
        current_track_index: usize,
    },
    #[serde(rename = "playback_sync")]
    PlaybackSync {
        room_id: String,
        current_track_index: usize,
        is_playing: bool,
        play_timestamp: u64,
        seek_position_sec: f64,
        server_now_ms: u64,
    },
    #[serde(rename = "playback_mode_updated")]
    PlaybackModeUpdated {
        room_id: String,
        shuffle_enabled: bool,
        repeat_mode: RepeatMode,
    },
    #[serde(rename = "users_updated")]
    UsersUpdated {
        room_id: String,
        connected_users: Vec<DeviceInfo>,
    },
    #[serde(rename = "download_progress")]
    DownloadProgress {
        task_id: String,
        youtube_id: String,
        title: String,
        status: String,
        message: Option<String>,
        track: Option<Track>,
    },
    #[serde(rename = "server_shutdown")]
    ServerShutdown {
        message: String,
    },
    #[serde(rename = "join_denied")]
    JoinDenied {
        room_id: String,
        reason: String,
    },
    #[serde(rename = "room_deleted")]
    RoomDeleted {
        room_id: String,
    },
}

pub struct RoomHandle {
    pub state: Arc<RwLock<RoomState>>,
    pub tx: broadcast::Sender<RoomBroadcastEvent>,
}

impl RoomHandle {
    pub fn new(initial_state: RoomState) -> Self {
        let (tx, _) = broadcast::channel(128);
        Self {
            state: Arc::new(RwLock::new(initial_state)),
            tx,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DownloadTaskStatus {
    pub task_id: String,
    pub youtube_id: String,
    pub title: String,
    pub room_id: Option<String>,
    pub requested_by: String,
    pub status: String, // "queued", "downloading", "completed", "failed"
    pub error: Option<String>,
    #[serde(default)]
    pub progress_detail: Option<String>,
    pub track: Option<Track>,
    pub updated_at_ms: u64,
}

#[derive(Clone)]
pub struct AppState {
    pub config: AppConfig,
    pub db: Arc<Database>,
    pub rooms: Arc<RwLock<HashMap<String, Arc<RoomHandle>>>>,
    pub downloads: Arc<RwLock<HashMap<String, DownloadTaskStatus>>>,
    pub in_flight_downloads: Arc<Mutex<HashSet<String>>>,
    pub download_tx: DownloadSender,
    pub global_tx: broadcast::Sender<RoomBroadcastEvent>,
    pub thumbnail_cache: Arc<Mutex<ThumbnailCache>>,
    pub admin_limiter: Arc<Mutex<AdminRateLimiter>>,
    pub auth_limiter: Arc<Mutex<AdminRateLimiter>>,
    pub playlist_lock: Arc<Mutex<()>>,
    pub pending_download_rooms: Arc<Mutex<HashMap<String, Vec<String>>>>,
}

pub fn validate_room_name(name: &str) -> Result<String, String> {
    let clean = name.trim();
    if clean.is_empty() {
        return Err("Nama Room tidak boleh kosong.".to_string());
    }
    if clean.chars().count() > 32 {
        return Err("Nama Room maksimal 32 karakter.".to_string());
    }
    if !clean
        .chars()
        .all(|c| c.is_alphanumeric() || c == ' ' || c == '-' || c == '_')
    {
        return Err("Nama Room hanya boleh berisi huruf, angka, spasi, '-', atau '_'.".to_string());
    }
    Ok(clean.to_string())
}

impl AppState {
    pub async fn ensure_default_lobby(&self) -> Arc<RoomHandle> {
        self.get_room_if_exists(DEFAULT_ROOM_ID)
            .await
            .expect("default Lobby room must always resolve")
    }

    pub async fn load_persisted_rooms(&self) {
        let _ = self.ensure_default_lobby().await;
        if let Ok(ids) = self.db.list_room_ids() {
            for id in ids {
                let _ = self.get_room_if_exists(&id).await;
            }
        }
    }

    pub async fn is_room_alive(&self, room_id: &str) -> bool {
        let normalized = if room_id.trim().is_empty() {
            DEFAULT_ROOM_ID
        } else {
            room_id.trim()
        };
        if normalized == DEFAULT_ROOM_ID {
            return true;
        }
        self.rooms.read().await.contains_key(normalized)
    }

    pub async fn get_room_if_exists(&self, room_id: &str) -> Option<Arc<RoomHandle>> {
        let normalized = if room_id.trim().is_empty() {
            DEFAULT_ROOM_ID
        } else {
            room_id.trim()
        };

        {
            let rooms = self.rooms.read().await;
            if let Some(handle) = rooms.get(normalized) {
                return Some(handle.clone());
            }
        }

        // Acquire write lock BEFORE checking DB to prevent resurrecting concurrently deleted rooms.
        let mut rooms = self.rooms.write().await;
        if let Some(handle) = rooms.get(normalized) {
            return Some(handle.clone());
        }

        let exists_in_db = normalized == DEFAULT_ROOM_ID
            || self.db.room_exists(normalized).unwrap_or(false);
        if !exists_in_db {
            return None;
        }

        let persisted = self
            .db
            .load_room_state(normalized)
            .unwrap_or_else(|_| RoomState::new(normalized));
        if normalized == DEFAULT_ROOM_ID && !self.db.room_exists(DEFAULT_ROOM_ID).unwrap_or(false) {
            let _ = self.db.save_room_state(&persisted);
        }
        let handle = Arc::new(RoomHandle::new(persisted));
        rooms.insert(normalized.to_string(), handle.clone());
        Some(handle)
    }

    pub async fn create_room(&self, room_id: &str) -> Result<Arc<RoomHandle>, String> {
        let clean = validate_room_name(room_id)?;
        if clean.eq_ignore_ascii_case(DEFAULT_ROOM_ID) {
            return Err(format!("Room '{}' sudah ada.", DEFAULT_ROOM_ID));
        }

        let mut rooms = self.rooms.write().await;
        if rooms.keys().any(|k| k.eq_ignore_ascii_case(&clean)) {
            return Err(format!("Room '{}' sudah ada.", clean));
        }
        if let Ok(db_ids) = self.db.list_room_ids() {
            if db_ids.iter().any(|k| k.eq_ignore_ascii_case(&clean)) {
                return Err(format!("Room '{}' sudah ada.", clean));
            }
        }

        let initial = RoomState::new(&clean);
        self.db
            .save_room_state(&initial)
            .map_err(|e| format!("Gagal menyimpan room: {}", e))?;
        let handle = Arc::new(RoomHandle::new(initial));
        rooms.insert(clean, handle.clone());
        Ok(handle)
    }

    pub async fn delete_room(&self, room_id: &str) -> Result<bool, String> {
        let clean = room_id.trim();
        if clean.is_empty() {
            return Err("Nama Room wajib diisi.".to_string());
        }
        if clean.eq_ignore_ascii_case(DEFAULT_ROOM_ID) {
            return Err("Room utama Lobby tidak dapat dihapus.".to_string());
        }

        let (removed_handle, existed_in_db) = {
            let mut rooms = self.rooms.write().await;
            let removed = rooms.remove(clean);
            let db_removed = self.db.delete_room_state(clean).unwrap_or(false);
            (removed, db_removed)
        };

        if let Some(handle) = &removed_handle {
            let _ = handle.tx.send(RoomBroadcastEvent::RoomDeleted {
                room_id: clean.to_string(),
            });
        }

        Ok(removed_handle.is_some() || existed_in_db)
    }

    pub async fn list_rooms_summary(&self) -> Vec<RoomSummary> {
        let mut ids = BTreeSet::new();
        ids.insert(DEFAULT_ROOM_ID.to_string());
        {
            let rooms = self.rooms.read().await;
            for k in rooms.keys() {
                ids.insert(k.clone());
            }
        }
        if let Ok(db_ids) = self.db.list_room_ids() {
            for id in db_ids {
                ids.insert(id);
            }
        }

        let mut ordered: Vec<String> = Vec::with_capacity(ids.len());
        ordered.push(DEFAULT_ROOM_ID.to_string());
        for id in ids {
            if id != DEFAULT_ROOM_ID {
                ordered.push(id);
            }
        }

        let mut summaries = Vec::with_capacity(ordered.len());
        for id in ordered {
            if let Some(handle) = self.get_room_if_exists(&id).await {
                let r_state = handle.state.read().await;
                let current_track_title = r_state
                    .playlist
                    .get(r_state.current_track_index)
                    .map(|t| t.title.clone());
                summaries.push(RoomSummary {
                    room_id: r_state.room_id.clone(),
                    listener_count: r_state.connected_users.len(),
                    track_count: r_state.playlist.len(),
                    is_playing: r_state.is_playing,
                    current_track_title,
                });
            }
        }
        summaries
    }

    /// Saves track to DB and adds it to `room_id` if that room exists.
    /// Broadcasts only a `PlaylistDeltaUpdated` event (no double broadcast).
    pub async fn add_track_to_room(&self, room_id: &str, track: Track) -> bool {
        let _ = self.db.save_track(&track);
        let Some(handle) = self.get_room_if_exists(room_id).await else {
            return false;
        };

        let added_info = {
            let mut state = handle.state.write().await;
            if state.playlist.iter().any(|t| t.id == track.id) {
                None
            } else {
                state.playlist.push(track.clone());
                if state.current_track_index >= state.playlist.len() && !state.playlist.is_empty() {
                    state.current_track_index = 0;
                }
                let _ = self.db.save_room_state(&state);
                Some((state.room_id.clone(), state.current_track_index))
            }
        };

        if let Some((rid, current_track_index)) = added_info {
            let _ = handle.tx.send(RoomBroadcastEvent::PlaylistDeltaUpdated {
                room_id: rid,
                delta: PlaylistDelta::Added { track },
                current_track_index,
            });
            return true;
        }
        false
    }

    pub async fn set_room_playback_mode(
        &self,
        room_id: &str,
        shuffle_enabled: Option<bool>,
        repeat_mode: Option<RepeatMode>,
    ) -> Option<(bool, RepeatMode)> {
        let handle = self.get_room_if_exists(room_id).await?;
        let (effective_shuffle, effective_repeat) = {
            let mut state = handle.state.write().await;
            if let Some(shuf) = shuffle_enabled {
                if state.shuffle_enabled != shuf {
                    state.shuffle_enabled = shuf;
                    state.played_in_shuffle.clear();
                    if shuf && !state.playlist.is_empty() {
                        let idx = state.current_track_index;
                        state.played_in_shuffle.insert(idx);
                    }
                }
            }
            if let Some(rep) = repeat_mode {
                state.repeat_mode = rep;
            }
            let _ = self.db.save_room_state(&state);
            (state.shuffle_enabled, state.repeat_mode)
        };

        let _ = handle.tx.send(RoomBroadcastEvent::PlaybackModeUpdated {
            room_id: room_id.to_string(),
            shuffle_enabled: effective_shuffle,
            repeat_mode: effective_repeat,
        });

        Some((effective_shuffle, effective_repeat))
    }

    fn pick_next_shuffled_index(state: &mut RoomState) -> Option<usize> {
        let len = state.playlist.len();
        if len == 0 {
            return None;
        }
        if len == 1 {
            return Some(0);
        }
        let cur = state.current_track_index.min(len - 1);
        state.played_in_shuffle.insert(cur);
        let candidates: Vec<usize> = (0..len)
            .filter(|i| !state.played_in_shuffle.contains(i))
            .collect();
        if candidates.is_empty() {
            state.played_in_shuffle.clear();
            state.played_in_shuffle.insert(cur);
            let fresh: Vec<usize> = (0..len).filter(|&i| i != cur).collect();
            let chosen = fresh[next_pseudo_random_usize(fresh.len())];
            state.played_in_shuffle.insert(chosen);
            Some(chosen)
        } else {
            let chosen = candidates[next_pseudo_random_usize(candidates.len())];
            state.played_in_shuffle.insert(chosen);
            Some(chosen)
        }
    }

    pub async fn advance_to_next_track(&self, room_id: &str) -> Option<usize> {
        let handle = self.get_room_if_exists(room_id).await?;
        let event = {
            let mut state = handle.state.write().await;
            if state.playlist.is_empty() {
                state.is_playing = false;
                state.current_track_index = 0;
                return None;
            }
            let len = state.playlist.len();
            let prev_idx = state.current_track_index.min(len - 1);
            let next_idx = if state.shuffle_enabled && len > 1 {
                Self::pick_next_shuffled_index(&mut state).unwrap_or(0)
            } else {
                (prev_idx + 1) % len
            };
            if len > 1 {
                state.play_history.push(prev_idx);
                if state.play_history.len() > 50 {
                    let excess = state.play_history.len() - 50;
                    state.play_history.drain(0..excess);
                }
            }
            state.current_track_index = next_idx;
            state.seek_position_sec = 0.0;
            state.is_playing = true;
            state.play_timestamp = target_server_play_timestamp();
            state.last_track_ended_ms = 0;
            let _ = self.db.save_room_state(&state);

            RoomBroadcastEvent::PlaybackSync {
                room_id: state.room_id.clone(),
                current_track_index: state.current_track_index,
                is_playing: state.is_playing,
                play_timestamp: state.play_timestamp,
                seek_position_sec: state.seek_position_sec,
                server_now_ms: current_epoch_ms(),
            }
        };

        let next_idx = match &event {
            RoomBroadcastEvent::PlaybackSync {
                current_track_index,
                ..
            } => Some(*current_track_index),
            _ => None,
        };
        let _ = handle.tx.send(event);
        next_idx
    }

    pub async fn handle_room_track_ended(
        &self,
        room_id: &str,
        finished_index: usize,
    ) -> Option<usize> {
        let handle = self.get_room_if_exists(room_id).await?;
        let event = {
            let mut state = handle.state.write().await;
            let now_ms = current_epoch_ms();
            if state.playlist.is_empty()
                || !state.is_playing
                || state.current_track_index != finished_index
                || now_ms.saturating_sub(state.last_track_ended_ms) < 2500
            {
                return None;
            }
            state.last_track_ended_ms = now_ms;
            let len = state.playlist.len();
            let cur = state.current_track_index.min(len - 1);

            if state.repeat_mode == RepeatMode::One {
                state.current_track_index = cur;
                state.seek_position_sec = 0.0;
                state.is_playing = true;
                state.play_timestamp = target_server_play_timestamp();
            } else if state.shuffle_enabled {
                state.played_in_shuffle.insert(cur);
                let remaining: Vec<usize> = (0..len)
                    .filter(|i| !state.played_in_shuffle.contains(i))
                    .collect();

                if remaining.is_empty() {
                    state.played_in_shuffle.clear();
                    if state.repeat_mode == RepeatMode::Off {
                        state.seek_position_sec = 0.0;
                        state.is_playing = false;
                        state.play_timestamp = current_epoch_ms();
                    } else {
                        if len > 1 {
                            state.play_history.push(cur);
                            if state.play_history.len() > 50 {
                                let excess = state.play_history.len() - 50;
                                state.play_history.drain(0..excess);
                            }
                            state.played_in_shuffle.insert(cur);
                            let fresh: Vec<usize> = (0..len).filter(|&i| i != cur).collect();
                            let chosen = fresh[next_pseudo_random_usize(fresh.len())];
                            state.played_in_shuffle.insert(chosen);
                            state.current_track_index = chosen;
                        } else {
                            state.current_track_index = 0;
                        }
                        state.seek_position_sec = 0.0;
                        state.is_playing = true;
                        state.play_timestamp = target_server_play_timestamp();
                    }
                } else {
                    let chosen = remaining[next_pseudo_random_usize(remaining.len())];
                    state.played_in_shuffle.insert(chosen);
                    state.play_history.push(cur);
                    if state.play_history.len() > 50 {
                        let excess = state.play_history.len() - 50;
                        state.play_history.drain(0..excess);
                    }
                    state.current_track_index = chosen;
                    state.seek_position_sec = 0.0;
                    state.is_playing = true;
                    state.play_timestamp = target_server_play_timestamp();
                }
            } else if cur + 1 < len {
                state.play_history.push(cur);
                if state.play_history.len() > 50 {
                    let excess = state.play_history.len() - 50;
                    state.play_history.drain(0..excess);
                }
                state.current_track_index = cur + 1;
                state.seek_position_sec = 0.0;
                state.is_playing = true;
                state.play_timestamp = target_server_play_timestamp();
            } else if state.repeat_mode == RepeatMode::All {
                if len > 1 {
                    state.play_history.push(cur);
                    if state.play_history.len() > 50 {
                        let excess = state.play_history.len() - 50;
                        state.play_history.drain(0..excess);
                    }
                }
                state.current_track_index = 0;
                state.seek_position_sec = 0.0;
                state.is_playing = true;
                state.play_timestamp = target_server_play_timestamp();
            } else {
                state.seek_position_sec = 0.0;
                state.is_playing = false;
                state.play_timestamp = current_epoch_ms();
            }

            let _ = self.db.save_room_state(&state);
            RoomBroadcastEvent::PlaybackSync {
                room_id: state.room_id.clone(),
                current_track_index: state.current_track_index,
                is_playing: state.is_playing,
                play_timestamp: state.play_timestamp,
                seek_position_sec: state.seek_position_sec,
                server_now_ms: current_epoch_ms(),
            }
        };

        let next_idx = match &event {
            RoomBroadcastEvent::PlaybackSync {
                current_track_index,
                ..
            } => Some(*current_track_index),
            _ => None,
        };
        let _ = handle.tx.send(event);
        next_idx
    }

    pub async fn go_to_prev_track(&self, room_id: &str) -> Option<usize> {
        let handle = self.get_room_if_exists(room_id).await?;
        let event = {
            let mut state = handle.state.write().await;
            if state.playlist.is_empty() {
                state.is_playing = false;
                state.current_track_index = 0;
                return None;
            }
            let len = state.playlist.len();
            let cur = state.current_track_index.min(len - 1);
            let prev_idx = if state.shuffle_enabled && len > 1 {
                let mut found = None;
                while let Some(hist) = state.play_history.pop() {
                    if hist < len && hist != cur {
                        found = Some(hist);
                        break;
                    }
                }
                found.unwrap_or_else(|| (cur + len - 1) % len)
            } else {
                (cur + len - 1) % len
            };

            state.current_track_index = prev_idx;
            state.seek_position_sec = 0.0;
            state.is_playing = true;
            state.play_timestamp = target_server_play_timestamp();
            state.last_track_ended_ms = 0;
            let _ = self.db.save_room_state(&state);

            RoomBroadcastEvent::PlaybackSync {
                room_id: state.room_id.clone(),
                current_track_index: state.current_track_index,
                is_playing: state.is_playing,
                play_timestamp: state.play_timestamp,
                seek_position_sec: state.seek_position_sec,
                server_now_ms: current_epoch_ms(),
            }
        };

        let prev_idx = match &event {
            RoomBroadcastEvent::PlaybackSync {
                current_track_index,
                ..
            } => Some(*current_track_index),
            _ => None,
        };
        let _ = handle.tx.send(event);
        prev_idx
    }

    pub async fn remove_track_globally(&self, track_id: &str) {
        let mut room_ids = BTreeSet::new();
        room_ids.insert(DEFAULT_ROOM_ID.to_string());
        {
            let rooms = self.rooms.read().await;
            for k in rooms.keys() {
                room_ids.insert(k.clone());
            }
        }
        if let Ok(db_ids) = self.db.list_room_ids() {
            for id in db_ids {
                room_ids.insert(id);
            }
        }

        for room_id in room_ids {
            if let Some(handle) = self.get_room_if_exists(&room_id).await {
                let updates = {
                    let mut state = handle.state.write().await;
                    let mut removed_before = 0usize;
                    let mut active_removed = false;
                    for (idx, t) in state.playlist.iter().enumerate() {
                        if t.id == track_id || t.youtube_id == track_id {
                            if idx < state.current_track_index {
                                removed_before += 1;
                            } else if idx == state.current_track_index {
                                active_removed = true;
                            }
                        }
                    }

                    let old_len = state.playlist.len();
                    state
                        .playlist
                        .retain(|t| t.id != track_id && t.youtube_id != track_id);

                    if state.playlist.len() != old_len {
                        state.play_history.clear();
                        state.played_in_shuffle.clear();
                        if state.playlist.is_empty() {
                            state.current_track_index = 0;
                            state.is_playing = false;
                            state.seek_position_sec = 0.0;
                            state.play_timestamp = current_epoch_ms();
                            state.last_track_ended_ms = 0;
                        } else {
                            state.current_track_index =
                                state.current_track_index.saturating_sub(removed_before);
                            if state.current_track_index >= state.playlist.len() {
                                state.current_track_index = 0;
                            }
                            if active_removed {
                                state.seek_position_sec = 0.0;
                                state.last_track_ended_ms = 0;
                                state.play_timestamp = if state.is_playing {
                                    target_server_play_timestamp()
                                } else {
                                    current_epoch_ms()
                                };
                            }
                        }
                        let _ = self.db.save_room_state(&state);
                        Some((
                            RoomBroadcastEvent::PlaylistUpdated {
                                room_id: state.room_id.clone(),
                                playlist: state.playlist.clone(),
                                current_track_index: state.current_track_index,
                            },
                            if active_removed {
                                Some(RoomBroadcastEvent::PlaybackSync {
                                    room_id: state.room_id.clone(),
                                    current_track_index: state.current_track_index,
                                    is_playing: state.is_playing,
                                    play_timestamp: state.play_timestamp,
                                    seek_position_sec: state.seek_position_sec,
                                    server_now_ms: current_epoch_ms(),
                                })
                            } else {
                                None
                            },
                        ))
                    } else {
                        None
                    }
                };

                if let Some((pl_ev, sync_opt)) = updates {
                    let _ = handle.tx.send(pl_ev);
                    if let Some(sync_ev) = sync_opt {
                        let _ = handle.tx.send(sync_ev);
                    }
                }
            }
        }

        let _ = self.db.remove_track_from_all_custom_playlists(track_id);
    }
}
