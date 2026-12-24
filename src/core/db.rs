use std::collections::HashMap;
use std::env;
use std::path::{Path, PathBuf};
use anyhow::Result;
use serde::{Deserialize, Serialize};

use crate::core::admin::AdminConfig;
use crate::core::state::{RepeatMode, RoomState, Track};

const ROOMS_TREE: &str = "rooms_v3";
const TRACKS_TREE: &str = "tracks_v3";
const CUSTOM_PLAYLISTS_TREE: &str = "custom_playlists_v3";
const ADMIN_TREE: &str = "admin_v3";
const ADMIN_CONFIG_KEY: &[u8] = b"config";
const LYRICS_CACHE_TREE: &str = "lyrics_cache_v3";
const LYRICS_TRANS_TREE: &str = "lyrics_trans_v3";
const LYRICS_META_TREE: &str = "lyrics_meta_v1";

#[derive(Debug, Serialize, Deserialize)]
struct PersistedRoom {
    pub room_id: String,
    pub playlist: Vec<Track>,
    pub current_track_index: usize,
    #[serde(default)]
    pub shuffle_enabled: bool,
    #[serde(default)]
    pub repeat_mode: RepeatMode,
}

pub struct Database {
    db: sled::Db,
    pub db_path: PathBuf,
}

impl Database {
    /// Initializes Sled embedded DB at `data_dir/state.db` with automatic fallback to temp paths
    /// and a final temporary in-memory Sled mode if all disk paths are read-only (`EROFS` / `EACCES`).
    pub fn open(data_dir: &Path) -> Result<Self> {
        let candidates = [
            data_dir.join("state.db"),
            env::temp_dir().join("senandung_state.db"),
            PathBuf::from("/tmp/senandung_state.db"),
        ];

        for db_path in &candidates {
            if let Some(parent) = db_path.parent() {
                let _ = std::fs::create_dir_all(parent);
            }
            let cfg = sled::Config::new()
                .path(db_path)
                .cache_capacity(256 * 1024) // 256KB page cache
                .segment_size(8_192)        // 8KB segment size prevents 20MB+ IO buffer preallocation
                .flush_every_ms(Some(5000)); // Batch writes every 5s to protect SD Card

            if let Ok(db) = cfg.open() {
                return Ok(Self {
                    db,
                    db_path: db_path.clone(),
                });
            }
        }

        // Ultimate zero-crash fallback: temporary Sled instance when entire filesystem is read-only
        let tmp_path = env::temp_dir().join("senandung_mem_state.db");
        let db = sled::Config::new()
            .path(&tmp_path)
            .temporary(true)
            .cache_capacity(256 * 1024)
            .segment_size(8_192)
            .open()?;

        Ok(Self {
            db,
            db_path: PathBuf::from("memory://temporary-sled"),
        })
    }

    pub fn load_admin_config(&self) -> Result<Option<AdminConfig>> {
        let tree = self.db.open_tree(ADMIN_TREE)?;
        if let Some(bytes) = tree.get(ADMIN_CONFIG_KEY)? {
            let cfg: AdminConfig = serde_json::from_slice(&bytes)?;
            return Ok(Some(cfg));
        }
        Ok(None)
    }

    pub fn save_admin_config(&self, cfg: &AdminConfig) -> Result<()> {
        let tree = self.db.open_tree(ADMIN_TREE)?;
        let bytes = serde_json::to_vec(cfg)?;
        tree.insert(ADMIN_CONFIG_KEY, bytes)?;
        Ok(())
    }

    pub fn clear_admin_config(&self) -> Result<()> {
        let tree = self.db.open_tree(ADMIN_TREE)?;
        tree.remove(ADMIN_CONFIG_KEY)?;
        Ok(())
    }

    pub fn save_room_state(&self, room: &RoomState) -> Result<()> {
        let tree = self.db.open_tree(ROOMS_TREE)?;
        let persisted = PersistedRoom {
            room_id: room.room_id.clone(),
            playlist: room.playlist.clone(),
            current_track_index: room.current_track_index,
            shuffle_enabled: room.shuffle_enabled,
            repeat_mode: room.repeat_mode,
        };
        let bytes = serde_json::to_vec(&persisted)?;
        tree.insert(room.room_id.as_bytes(), bytes)?;
        Ok(())
    }

    pub fn load_room_state(&self, room_id: &str) -> Result<RoomState> {
        let tree = self.db.open_tree(ROOMS_TREE)?;
        if let Some(bytes) = tree.get(room_id.as_bytes())? {
            let persisted: PersistedRoom = serde_json::from_slice(&bytes)?;
            let mut state = RoomState::new(&persisted.room_id);
            state.playlist = persisted
                .playlist
                .into_iter()
                .filter(|t| t.file_path.exists())
                .collect();
            if persisted.current_track_index < state.playlist.len() {
                state.current_track_index = persisted.current_track_index;
            }
            state.shuffle_enabled = persisted.shuffle_enabled;
            state.repeat_mode = persisted.repeat_mode;
            return Ok(state);
        }
        Ok(RoomState::new(room_id))
    }

    pub fn list_room_ids(&self) -> Result<Vec<String>> {
        let tree = self.db.open_tree(ROOMS_TREE)?;
        let mut ids = Vec::new();
        for item in tree.iter() {
            if let Ok((key, _)) = item {
                if let Ok(id) = std::str::from_utf8(&key) {
                    ids.push(id.to_string());
                }
            }
        }
        Ok(ids)
    }

    pub fn room_exists(&self, room_id: &str) -> Result<bool> {
        let tree = self.db.open_tree(ROOMS_TREE)?;
        Ok(tree.contains_key(room_id.as_bytes())?)
    }

    pub fn delete_room_state(&self, room_id: &str) -> Result<bool> {
        let tree = self.db.open_tree(ROOMS_TREE)?;
        let removed = tree.remove(room_id.as_bytes())?;
        Ok(removed.is_some())
    }

    pub fn save_track(&self, track: &Track) -> Result<()> {
        let tree = self.db.open_tree(TRACKS_TREE)?;
        let bytes = serde_json::to_vec(track)?;
        tree.insert(track.id.as_bytes(), bytes)?;
        Ok(())
    }

    pub fn get_track(&self, track_id: &str) -> Result<Option<Track>> {
        let tree = self.db.open_tree(TRACKS_TREE)?;
        if let Some(bytes) = tree.get(track_id.as_bytes())? {
            let track: Track = serde_json::from_slice(&bytes)?;
            return Ok(Some(track));
        }
        Ok(None)
    }

    pub fn delete_track(&self, track_id: &str) -> Result<Option<Track>> {
        let tree = self.db.open_tree(TRACKS_TREE)?;
        if let Some(bytes) = tree.remove(track_id.as_bytes())? {
            let track: Track = serde_json::from_slice(&bytes)?;
            return Ok(Some(track));
        }
        for item in tree.iter() {
            if let Ok((key, val)) = item {
                if let Ok(track) = serde_json::from_slice::<Track>(&val) {
                    if track.id == track_id || track.youtube_id == track_id {
                        let _ = tree.remove(&key);
                        return Ok(Some(track));
                    }
                }
            }
        }
        Ok(None)
    }

    pub fn list_all_tracks(&self) -> Result<Vec<Track>> {
        let tree = self.db.open_tree(TRACKS_TREE)?;
        let mut tracks = Vec::new();
        for item in tree.iter() {
            if let Ok((_, val)) = item {
                if let Ok(track) = serde_json::from_slice::<Track>(&val) {
                    if track.file_path.exists() {
                        tracks.push(track);
                    }
                }
            }
        }
        tracks.sort_by(|a, b| b.added_at_ms.cmp(&a.added_at_ms));
        Ok(tracks)
    }

    pub async fn flush_async(&self) -> Result<usize> {
        let flushed = self.db.flush_async().await?;
        Ok(flushed)
    }

    /// Create an empty custom playlist if it does not already exist.
    pub fn create_custom_playlist(&self, name: &str) -> Result<bool> {
        let clean = name.trim();
        let tree = self.db.open_tree(CUSTOM_PLAYLISTS_TREE)?;
        if tree.contains_key(clean.as_bytes())? {
            return Ok(false);
        }
        let empty: Vec<Track> = Vec::new();
        let bytes = serde_json::to_vec(&empty)?;
        tree.insert(clean.as_bytes(), bytes)?;
        Ok(true)
    }

    /// Save tracks for a specific custom playlist name
    pub fn save_custom_playlist(&self, name: &str, tracks: &[Track]) -> Result<()> {
        let tree = self.db.open_tree(CUSTOM_PLAYLISTS_TREE)?;
        let bytes = serde_json::to_vec(tracks)?;
        tree.insert(name.as_bytes(), bytes)?;
        Ok(())
    }

    /// Load all custom playlists as a HashMap of name -> tracks
    pub fn load_custom_playlists(&self) -> Result<HashMap<String, Vec<Track>>> {
        let tree = self.db.open_tree(CUSTOM_PLAYLISTS_TREE)?;
        let mut map = HashMap::new();
        for item in tree.iter() {
            if let Ok((key, val)) = item {
                if let (Ok(name), Ok(tracks)) = (
                    std::str::from_utf8(&key),
                    serde_json::from_slice::<Vec<Track>>(&val),
                ) {
                    map.insert(name.to_string(), tracks);
                }
            }
        }
        if !map.contains_key("Favorit") {
            map.insert("Favorit".to_string(), Vec::new());
        }
        Ok(map)
    }

    /// Delete a custom playlist by name
    pub fn delete_custom_playlist(&self, name: &str) -> Result<bool> {
        let tree = self.db.open_tree(CUSTOM_PLAYLISTS_TREE)?;
        let removed = tree.remove(name.as_bytes())?;
        Ok(removed.is_some())
    }

    pub fn remove_track_from_all_custom_playlists(&self, track_id: &str) -> Result<usize> {
        let tree = self.db.open_tree(CUSTOM_PLAYLISTS_TREE)?;
        let mut updated_count = 0;
        for item in tree.iter() {
            if let Ok((key, val)) = item {
                if let (Ok(name), Ok(mut tracks)) = (
                    std::str::from_utf8(&key),
                    serde_json::from_slice::<Vec<Track>>(&val),
                ) {
                    let before = tracks.len();
                    tracks.retain(|t| t.id != track_id && t.youtube_id != track_id);
                    if tracks.len() != before {
                        self.save_custom_playlist(name, &tracks)?;
                        updated_count += 1;
                    }
                }
            }
        }
        Ok(updated_count)
    }

    pub fn get_cached_lyrics(&self, key: &str) -> Result<Option<Vec<u8>>> {
        let tree = self.db.open_tree(LYRICS_CACHE_TREE)?;
        Ok(tree.get(key.as_bytes())?.map(|v| v.to_vec()))
    }

    pub fn save_cached_lyrics(&self, key: &str, bytes: &[u8]) -> Result<()> {
        let tree = self.db.open_tree(LYRICS_CACHE_TREE)?;
        tree.insert(key.as_bytes(), bytes)?;
        Ok(())
    }

    pub fn get_cached_translation(&self, key: &str) -> Result<Option<Vec<u8>>> {
        let tree = self.db.open_tree(LYRICS_TRANS_TREE)?;
        Ok(tree.get(key.as_bytes())?.map(|v| v.to_vec()))
    }

    pub fn save_cached_translation(&self, key: &str, bytes: &[u8]) -> Result<()> {
        let tree = self.db.open_tree(LYRICS_TRANS_TREE)?;
        tree.insert(key.as_bytes(), bytes)?;
        Ok(())
    }

    pub fn clear_cached_lyrics_for_track(&self, track_id: &str) -> Result<usize> {
        let tree = self.db.open_tree(LYRICS_CACHE_TREE)?;
        let prefix = format!("{}|", track_id);
        let mut keys_to_remove = Vec::new();
        for item in tree.scan_prefix(prefix.as_bytes()) {
            let (k, _) = item?;
            keys_to_remove.push(k);
        }
        let count = keys_to_remove.len();
        for k in keys_to_remove {
            tree.remove(k)?;
        }
        Ok(count)
    }

    pub fn get_lyrics_meta(&self, track_id: &str) -> Result<Option<Vec<u8>>> {
        let tree = self.db.open_tree(LYRICS_META_TREE)?;
        Ok(tree.get(track_id.as_bytes())?.map(|v| v.to_vec()))
    }

    pub fn save_lyrics_meta(&self, track_id: &str, bytes: &[u8]) -> Result<()> {
        let tree = self.db.open_tree(LYRICS_META_TREE)?;
        tree.insert(track_id.as_bytes(), bytes)?;
        Ok(())
    }

    pub fn delete_lyrics_meta(&self, track_id: &str) -> Result<()> {
        let tree = self.db.open_tree(LYRICS_META_TREE)?;
        tree.remove(track_id.as_bytes())?;
        Ok(())
    }

    pub fn list_all_lyrics_meta(&self) -> Result<HashMap<String, Vec<u8>>> {
        let tree = self.db.open_tree(LYRICS_META_TREE)?;
        let mut out = HashMap::new();
        for item in tree.iter() {
            let (k, v) = item?;
            if let Ok(key_str) = String::from_utf8(k.to_vec()) {
                out.insert(key_str, v.to_vec());
            }
        }
        Ok(out)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_custom_playlist_persistence() {
        let tmp_dir = tempfile::tempdir().unwrap();
        let db = Database::open(tmp_dir.path()).unwrap();

        let playlists = db.load_custom_playlists().unwrap();
        assert!(playlists.contains_key("Favorit"));

        assert!(db.create_custom_playlist("Santai").unwrap());
        assert!(!db.create_custom_playlist("Santai").unwrap());

        let test_tracks = vec![Track {
            id: "track-1".to_string(),
            youtube_id: "yt-1".to_string(),
            title: "Test Title".to_string(),
            artist: "Test Artist".to_string(),
            duration_sec: 180,
            thumbnail_url: "http://example.com/thumb.jpg".to_string(),
            file_path: PathBuf::from("/tmp/track-1.mp3"),
            added_by: "Test".to_string(),
            added_at_ms: 1000,
        }];

        db.save_custom_playlist("Santai", &test_tracks).unwrap();
        let updated = db.load_custom_playlists().unwrap();
        assert_eq!(updated.get("Santai").unwrap().len(), 1);
        assert_eq!(updated.get("Santai").unwrap()[0].title, "Test Title");

        let cleaned = db.remove_track_from_all_custom_playlists("track-1").unwrap();
        assert_eq!(cleaned, 1);
        let after_clean = db.load_custom_playlists().unwrap();
        assert!(after_clean.get("Santai").unwrap().is_empty());

        let deleted = db.delete_custom_playlist("Santai").unwrap();
        assert!(deleted);
        let after_delete = db.load_custom_playlists().unwrap();
        assert!(!after_delete.contains_key("Santai"));
    }

    #[test]
    fn test_admin_and_room_persistence() {
        let tmp_dir = tempfile::tempdir().unwrap();
        let db = Database::open(tmp_dir.path()).unwrap();

        assert!(db.load_admin_config().unwrap().is_none());
        let cfg = AdminConfig::new_with_pin("9876");
        db.save_admin_config(&cfg).unwrap();
        let loaded = db.load_admin_config().unwrap().unwrap();
        assert!(loaded.verify_pin("9876"));

        let room = RoomState::new("Kafe");
        db.save_room_state(&room).unwrap();
        assert!(db.room_exists("Kafe").unwrap());
        assert!(db.list_room_ids().unwrap().contains(&"Kafe".to_string()));
        assert!(db.delete_room_state("Kafe").unwrap());
        assert!(!db.room_exists("Kafe").unwrap());

        db.clear_admin_config().unwrap();
        assert!(db.load_admin_config().unwrap().is_none());
    }
}
