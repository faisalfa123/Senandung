use std::fs;
use std::num::NonZeroUsize;
use std::path::{Path, PathBuf};
use std::time::Duration;
use anyhow::{anyhow, Context, Result};
use lru::LruCache;
use tokio::process::Command;
use tokio::time::timeout;
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct CachedThumbnailEntry {
    pub path: PathBuf,
    pub size_bytes: u64,
    pub last_modified_http: String,
    pub etag: String,
}

/// Tier 3: LRU Disk Cache for dynamic thumbnails/artwork.
/// Strictly bounded to maximum 500 items and configurable max MB total size on disk.
pub struct ThumbnailCache {
    cache: LruCache<String, CachedThumbnailEntry>,
    pub max_size_bytes: u64,
    pub current_size_bytes: u64,
    pub cache_dir: PathBuf,
}

pub fn sanitize_thumbnail_id(video_id: &str) -> Option<String> {
    let clean_id: String = video_id
        .trim_end_matches(".jpg")
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_')
        .collect();
    if clean_id.is_empty() {
        None
    } else {
        Some(clean_id)
    }
}

impl ThumbnailCache {
    pub fn new(base_cache_dir: &Path, max_size_mb: u64) -> Self {
        let thumb_dir = base_cache_dir.join("thumbnails");
        let _ = fs::create_dir_all(&thumb_dir);

        let bounded_mb = max_size_mb.clamp(1, 100);
        let mut instance = Self {
            cache: LruCache::new(NonZeroUsize::new(500).unwrap()),
            max_size_bytes: bounded_mb * 1024 * 1024,
            current_size_bytes: 0,
            cache_dir: thumb_dir,
        };
        instance.hydrate_existing_files();
        instance
    }

    fn hydrate_existing_files(&mut self) {
        let Ok(entries) = fs::read_dir(&self.cache_dir) else {
            return;
        };

        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().and_then(|e| e.to_str()) != Some("jpg") {
                continue;
            }
            let Some(stem) = path.file_stem().and_then(|s| s.to_str()) else {
                continue;
            };
            if let Ok(meta) = entry.metadata() {
                let size = meta.len();
                if size == 0 {
                    let _ = fs::remove_file(&path);
                    continue;
                }
                let entry_info = CachedThumbnailEntry {
                    path: path.clone(),
                    size_bytes: size,
                    last_modified_http: chrono::Utc::now().to_rfc2822(),
                    etag: format!("\"thumb-{}-{}\"", stem, size),
                };
                self.insert_with_eviction(stem.to_string(), entry_info);
            }
        }
    }

    /// Checks LRU index without blocking on network downloads.
    pub fn get_cached(&mut self, clean_id: &str) -> Option<CachedThumbnailEntry> {
        let existing = self.cache.get(clean_id).cloned()?;
        if existing.path.exists() {
            return Some(existing);
        }
        if let Some(removed) = self.cache.pop(clean_id) {
            self.current_size_bytes = self.current_size_bytes.saturating_sub(removed.size_bytes);
        }
        None
    }

    /// Registers a downloaded or copied thumbnail into LRU memory index and enforces eviction caps.
    pub fn record_cached(&mut self, clean_id: String, path: PathBuf) -> Result<CachedThumbnailEntry> {
        let meta = fs::metadata(&path)?;
        let size = meta.len();
        if size == 0 {
            let _ = fs::remove_file(&path);
            return Err(anyhow!("Downloaded thumbnail is empty"));
        }

        let entry_info = CachedThumbnailEntry {
            path,
            size_bytes: size,
            last_modified_http: chrono::Utc::now().to_rfc2822(),
            etag: format!("\"thumb-{}-{}\"", clean_id, size),
        };

        self.insert_with_eviction(clean_id, entry_info.clone());
        Ok(entry_info)
    }

    fn insert_with_eviction(&mut self, key: String, entry: CachedThumbnailEntry) {
        if let Some(old) = self.cache.pop(&key) {
            self.current_size_bytes = self.current_size_bytes.saturating_sub(old.size_bytes);
        }

        if self.cache.len() >= self.cache.cap().get() {
            if let Some((_, evicted)) = self.cache.pop_lru() {
                self.current_size_bytes = self.current_size_bytes.saturating_sub(evicted.size_bytes);
                let _ = fs::remove_file(&evicted.path);
            }
        }

        while self.current_size_bytes + entry.size_bytes > self.max_size_bytes {
            let Some((_, evicted)) = self.cache.pop_lru() else {
                break;
            };
            self.current_size_bytes = self.current_size_bytes.saturating_sub(evicted.size_bytes);
            if evicted.path != entry.path {
                let _ = fs::remove_file(&evicted.path);
            }
        }

        self.cache.put(key, entry.clone());
        self.current_size_bytes += entry.size_bytes;
    }
}

/// Downloads or copies a thumbnail onto disk WITHOUT holding the ThumbnailCache mutex.
/// Uses a unique temp file and atomic rename so concurrent requests never corrupt one another.
pub async fn download_thumbnail_to_disk(
    cache_dir: &Path,
    clean_id: &str,
    music_dir: &Path,
    fallback_music_dir: &Path,
) -> Result<PathBuf> {
    let target_cache_path = cache_dir.join(format!("{}.jpg", clean_id));
    if target_cache_path.exists() {
        if let Ok(meta) = tokio::fs::metadata(&target_cache_path).await {
            if meta.len() > 0 {
                return Ok(target_cache_path);
            }
        }
    }

    // Check if yt-dlp already saved thumbnail alongside audio
    let local_candidates = [
        music_dir.join(format!("{}.jpg", clean_id)),
        fallback_music_dir.join(format!("{}.jpg", clean_id)),
    ];
    for candidate in &local_candidates {
        if candidate.exists() {
            let tmp_path = cache_dir.join(format!("{}.{}.tmp", clean_id, Uuid::new_v4()));
            if tokio::fs::copy(candidate, &tmp_path).await.is_ok() {
                if tokio::fs::rename(&tmp_path, &target_cache_path).await.is_ok() {
                    return Ok(target_cache_path);
                }
                let _ = tokio::fs::remove_file(&tmp_path).await;
            }
        }
    }

    let tmp_path = cache_dir.join(format!("{}.{}.tmp", clean_id, Uuid::new_v4()));
    let url = format!("https://i.ytimg.com/vi/{}/hqdefault.jpg", clean_id);
    let tmp_str = tmp_path.to_string_lossy().to_string();

    let mut cmd = Command::new("curl");
    cmd.args(["-sL", "--fail", "--max-time", "10", "-o", &tmp_str, &url]);

    let output = timeout(Duration::from_secs(12), cmd.output())
        .await
        .context("Thumbnail download timed out")?
        .context("Failed to spawn curl for thumbnail")?;

    if !output.status.success() || !tmp_path.exists() {
        let _ = tokio::fs::remove_file(&tmp_path).await;
        return Err(anyhow!("Failed to download thumbnail for {}", clean_id));
    }

    let meta = tokio::fs::metadata(&tmp_path).await?;
    if meta.len() == 0 {
        let _ = tokio::fs::remove_file(&tmp_path).await;
        return Err(anyhow!("Downloaded thumbnail is empty"));
    }

    tokio::fs::rename(&tmp_path, &target_cache_path).await?;
    Ok(target_cache_path)
}
