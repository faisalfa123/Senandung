use std::collections::hash_map::DefaultHasher;
use std::hash::{Hash, Hasher};
use std::path::Path;
use std::time::Duration;

use serde::{Deserialize, Serialize};
use serde_json::Value;
use tokio::process::Command;
use tokio::time::timeout;

use crate::core::state::{AppState, Track};

pub const DEFAULT_SOURCE_ORDER: [&str; 9] = [
    "local",
    "youtube_music",
    "better_lyrics",
    "unison",
    "binilyrics",
    "lrclib",
    "netease",
    "kugou",
    "qq_music",
];

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct LyricWord {
    pub time_ms: u64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub end_ms: Option<u64>,
    pub text: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct LyricLine {
    pub time_ms: u64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub end_ms: Option<u64>,
    pub text: String,
    #[serde(default)]
    pub words: Vec<LyricWord>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub romanized: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub translated: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SourceAttempt {
    pub source_id: String,
    pub label: String,
    pub status: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LyricsResponse {
    pub track_id: String,
    pub source_id: String,
    pub source_label: String,
    pub sync_type: String, // "syllable" | "word" | "line" | "plain" | "none"
    pub lines: Vec<LyricLine>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub plain_text: Option<String>,
    pub tried_sources: Vec<SourceAttempt>,
    pub cached: bool,
}

#[derive(Debug, Clone, Deserialize)]
pub struct TranslateLyricsRequest {
    pub track_id: String,
    pub target_lang: String,
    pub lines: Vec<String>,
    #[serde(default)]
    pub need_translation: bool,
    #[serde(default)]
    pub need_romanization: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TranslateLyricsResponse {
    pub translations: Vec<Option<String>>,
    pub romanizations: Vec<Option<String>>,
    pub provider: String,
    pub cached: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TrackLyricsMeta {
    pub status: String, // "has_lyrics" | "no_lyrics" | "pending"
    pub attempts: u8,
    #[serde(default)]
    pub source_id: Option<String>,
    #[serde(default)]
    pub sync_type: Option<String>,
    #[serde(default)]
    pub last_checked_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LyricsLibrarySummary {
    pub total: usize,
    pub has_lyrics: usize,
    pub no_lyrics: usize,
    pub pending: usize,
    pub scanning: bool,
}

static BACKFILL_RUNNING: std::sync::atomic::AtomicBool =
    std::sync::atomic::AtomicBool::new(false);

pub fn is_backfill_running() -> bool {
    BACKFILL_RUNNING.load(std::sync::atomic::Ordering::SeqCst)
}

pub fn source_label(id: &str) -> &'static str {
    match id {
        "local" => "Lokal (.lrc)",
        "better_lyrics" => "Better Lyrics",
        "unison" => "Unison",
        "binilyrics" => "BiniLyrics",
        "lrclib" => "LRCLib",
        "netease" => "NetEase Cloud Music",
        "kugou" => "KuGou (Legato)",
        "qq_music" => "QQ Music (Portato)",
        "youtube_music" => "YouTube Music",
        _ => "Sumber Kustom",
    }
}

pub fn is_real_synced(sync_type: &str) -> bool {
    matches!(sync_type, "syllable" | "word" | "line")
}

pub fn sync_rank(sync_type: &str) -> u8 {
    match sync_type {
        "syllable" => 4,
        "word" => 3,
        "line" => 2,
        "estimated" | "plain" => 1,
        _ => 0,
    }
}

fn is_lrc_metadata_line(raw_line: &str) -> bool {
    let trimmed = raw_line.trim().trim_start_matches('\u{feff}');
    if let Some(rest) = trimmed.strip_prefix('[') {
        if let Some(close_idx) = rest.find(']') {
            let tag = &rest[..close_idx];
            if !tag.is_empty()
                && !tag.chars().next().map(|c| c.is_ascii_digit()).unwrap_or(false)
                && tag.contains(':')
            {
                return true;
            }
        }
    }
    false
}

pub fn strip_lrc_metadata_lines(raw: &str) -> String {
    raw.lines()
        .map(|l| l.trim().trim_start_matches('\u{feff}'))
        .filter(|l| !l.is_empty() && !is_lrc_metadata_line(l))
        .collect::<Vec<_>>()
        .join("\n")
}

fn has_leaked_metadata_line(lines: &[LyricLine]) -> bool {
    lines.iter().any(|l| is_lrc_metadata_line(&l.text))
}

pub fn parse_source_list(raw: Option<&str>, force_source: Option<&str>) -> Vec<String> {
    if let Some(forced) = force_source.map(str::trim).filter(|s| !s.is_empty()) {
        if DEFAULT_SOURCE_ORDER.contains(&forced) {
            return vec![forced.to_string()];
        }
    }
    if let Some(list_str) = raw {
        let mut parsed: Vec<String> = Vec::new();
        for item in list_str.split(',') {
            let clean = item.trim();
            if DEFAULT_SOURCE_ORDER.contains(&clean) && !parsed.iter().any(|x| x == clean) {
                parsed.push(clean.to_string());
            }
        }
        if !parsed.is_empty() {
            return parsed;
        }
    }
    DEFAULT_SOURCE_ORDER.iter().map(|s| s.to_string()).collect()
}

pub fn url_encode(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for byte in input.bytes() {
        match byte {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(byte as char);
            }
            b' ' => out.push_str("%20"),
            _ => out.push_str(&format!("%{:02X}", byte)),
        }
    }
    out
}

pub fn clean_lyrics_query(raw_title: &str, raw_artist: &str) -> (String, String) {
    let mut title = raw_title.trim().to_string();
    let mut artist = raw_artist.trim().to_string();

    // Strip common noise suffixes in brackets/parentheses
    let noise_phrases = [
        "(official music video)",
        "(official lyric video)",
        "(official video)",
        "(official audio)",
        "(lyric video)",
        "(lyrics video dan terjemahan)",
        "(lyrics video)",
        "(music video)",
        "(lirik lagu)",
        "(lirik)",
        "(lyrics)",
        "(hd)",
        "(4k)",
        "(mv)",
        "[official music video]",
        "[official lyric video]",
        "[official audio]",
        "[lirik lagu]",
        "[lirik]",
        "[lyrics]",
        "[hd]",
        "[mv]",
    ];

    for noise in noise_phrases {
        let lower = title.to_lowercase();
        if let Some(idx) = lower.find(noise) {
            let end = idx + noise.len();
            title.replace_range(idx..end, " ");
        }
    }

    // Remove pipe suffixes like "| Lirik", "|| Official Music Video"
    if let Some(pipe_idx) = title.find('|') {
        title.truncate(pipe_idx);
    }

    // Normalize whitespace
    title = title.split_whitespace().collect::<Vec<_>>().join(" ");

    let lower_artist = artist.to_lowercase();
    let generic_artist = lower_artist.is_empty()
        || lower_artist.contains("youtube")
        || lower_artist.contains("koleksi lokal")
        || lower_artist.contains("musik berisik")
        || lower_artist.contains("indolirik")
        || lower_artist.contains("delirik")
        || lower_artist.contains("lirik")
        || lower_artist.contains("topic")
        || lower_artist.contains("artis tidak diketahui")
        || lower_artist.contains("unknown");

    // Split "Artist - Title" when uploader looks like a generic channel
    if let Some((lhs, rhs)) = title.split_once(" - ") {
        let lhs_clean = lhs.trim();
        let rhs_clean = rhs.trim();
        if !lhs_clean.is_empty() && !rhs_clean.is_empty() {
            if generic_artist {
                artist = lhs_clean.to_string();
                title = rhs_clean.to_string();
            } else if lhs_clean.eq_ignore_ascii_case(&artist) {
                title = rhs_clean.to_string();
            }
        }
    }

    if generic_artist && artist.eq_ignore_ascii_case(raw_artist.trim()) {
        artist = String::new();
    }

    (title.trim().to_string(), artist.trim().to_string())
}

fn parse_timestamp_to_ms(raw: &str) -> Option<u64> {
    let clean = raw.trim().trim_end_matches('s');
    if clean.contains(':') {
        let parts: Vec<&str> = clean.split(':').collect();
        let (h, m, s_part) = match parts.len() {
            2 => (0u64, parts[0].parse::<u64>().ok()?, parts[1]),
            3 => (parts[0].parse::<u64>().ok()?, parts[1].parse::<u64>().ok()?, parts[2]),
            _ => return None,
        };
        let (sec, frac_ms) = if let Some((s_str, f_str)) = s_part.split_once('.') {
            let s = s_str.parse::<u64>().ok()?;
            let digits: String = f_str.chars().filter(|c| c.is_ascii_digit()).take(3).collect();
            let padded = match digits.len() {
                0 => 0,
                1 => digits.parse::<u64>().ok()? * 100,
                2 => digits.parse::<u64>().ok()? * 10,
                _ => digits.parse::<u64>().ok()?,
            };
            (s, padded)
        } else {
            (s_part.parse::<u64>().ok()?, 0)
        };
        Some(h * 3_600_000 + m * 60_000 + sec * 1000 + frac_ms)
    } else if let Ok(secs_f) = clean.parse::<f64>() {
        if secs_f >= 0.0 {
            Some((secs_f * 1000.0).round() as u64)
        } else {
            None
        }
    } else {
        None
    }
}

pub fn parse_lrc(raw: &str) -> (String, Vec<LyricLine>) {
    let mut lines: Vec<LyricLine> = Vec::new();
    let mut has_word_sync = false;
    let mut offset_ms: i64 = 0;

    for raw_line in raw.lines() {
        let line = raw_line.trim();
        if line.is_empty() {
            continue;
        }
        if let Some(inner) = line.strip_prefix("[offset:").and_then(|s| s.strip_suffix(']')) {
            if let Ok(val) = inner.trim().parse::<i64>() {
                offset_ms = val;
            }
            continue;
        }
        // Skip metadata tags like [ar:...], [ti:...], [al:...], [by:...]
        if let Some(rest) = line.strip_prefix('[') {
            if let Some(close_idx) = rest.find(']') {
                let tag = &rest[..close_idx];
                if !tag.chars().next().map(|c| c.is_ascii_digit()).unwrap_or(false) {
                    continue;
                }
            }
        }

        let mut timestamps: Vec<u64> = Vec::new();
        let mut cursor = line;
        while cursor.starts_with('[') {
            let Some(close_idx) = cursor.find(']') else {
                break;
            };
            let tag = &cursor[1..close_idx];
            if let Some(ts) = parse_timestamp_to_ms(tag) {
                let adjusted = (ts as i64 - offset_ms).max(0) as u64;
                timestamps.push(adjusted);
                cursor = &cursor[close_idx + 1..];
            } else {
                break;
            }
        }

        if timestamps.is_empty() {
            continue;
        }

        let body = cursor.trim();
        let (plain_text, words) = parse_enhanced_lrc_words(body, timestamps[0]);
        if !words.is_empty() {
            has_word_sync = true;
        }

        for ts in timestamps {
            let line_words = if words.is_empty() {
                Vec::new()
            } else {
                words.clone()
            };
            lines.push(LyricLine {
                time_ms: ts,
                end_ms: None,
                text: plain_text.clone(),
                words: line_words,
                romanized: None,
                translated: None,
            });
        }
    }

    lines.sort_by_key(|l| l.time_ms);
    for i in 0..lines.len() {
        if lines[i].end_ms.is_none() {
            if i + 1 < lines.len() && lines[i + 1].time_ms > lines[i].time_ms {
                lines[i].end_ms = Some(lines[i + 1].time_ms);
            }
        }
    }

    if lines.is_empty() {
        return ("plain".to_string(), Vec::new());
    }
    let sync = if has_word_sync { "word" } else { "line" };
    (sync.to_string(), lines)
}

fn parse_enhanced_lrc_words(body: &str, default_time_ms: u64) -> (String, Vec<LyricWord>) {
    if !body.contains('<') || !body.contains('>') {
        return (body.to_string(), Vec::new());
    }
    let mut words: Vec<LyricWord> = Vec::new();
    let mut plain = String::new();
    let mut cur_time = default_time_ms;
    let mut rest = body;

    while let Some(open_idx) = rest.find('<') {
        let before = &rest[..open_idx];
        if !before.is_empty() {
            plain.push_str(before);
            if !words.is_empty() {
                words.last_mut().unwrap().text.push_str(before);
            } else if !before.trim().is_empty() {
                words.push(LyricWord {
                    time_ms: cur_time,
                    end_ms: None,
                    text: before.to_string(),
                });
            }
        }
        let after_open = &rest[open_idx + 1..];
        let Some(close_idx) = after_open.find('>') else {
            plain.push_str(&rest[open_idx..]);
            rest = "";
            break;
        };
        let tag = &after_open[..close_idx];
        if let Some(ts) = parse_timestamp_to_ms(tag) {
            if let Some(last) = words.last_mut() {
                if last.end_ms.is_none() && ts > last.time_ms {
                    last.end_ms = Some(ts);
                }
            }
            cur_time = ts;
            let next_start = &after_open[close_idx + 1..];
            let next_tag = next_start.find('<').unwrap_or(next_start.len());
            let chunk = &next_start[..next_tag];
            if !chunk.is_empty() {
                plain.push_str(chunk);
                words.push(LyricWord {
                    time_ms: cur_time,
                    end_ms: None,
                    text: chunk.to_string(),
                });
            }
            rest = &next_start[next_tag..];
        } else {
            plain.push('<');
            plain.push_str(tag);
            plain.push('>');
            rest = &after_open[close_idx + 1..];
        }
    }

    if !rest.is_empty() {
        plain.push_str(rest);
        if let Some(last) = words.last_mut() {
            last.text.push_str(rest);
        }
    }

    let trimmed = plain.split_whitespace().collect::<Vec<_>>().join(" ");
    if words.len() < 2 {
        (trimmed, Vec::new())
    } else {
        (trimmed, words)
    }
}

fn decode_xml_entities(input: &str) -> String {
    input
        .replace("&amp;", "&")
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .replace("&quot;", "\"")
        .replace("&apos;", "'")
        .replace("&#39;", "'")
}

fn extract_attr(attrs: &str, name: &str) -> Option<String> {
    let needle = format!("{}=\"", name);
    if let Some(idx) = attrs.find(&needle) {
        let val_start = &attrs[idx + needle.len()..];
        if let Some(end) = val_start.find('"') {
            return Some(val_start[..end].to_string());
        }
    }
    let needle_sq = format!("{}='", name);
    if let Some(idx) = attrs.find(&needle_sq) {
        let val_start = &attrs[idx + needle_sq.len()..];
        if let Some(end) = val_start.find('\'') {
            return Some(val_start[..end].to_string());
        }
    }
    None
}

pub fn parse_ttml(xml: &str) -> (String, Vec<LyricLine>) {
    let mut lines: Vec<LyricLine> = Vec::new();
    let mut has_syllables = false;
    let mut cursor = xml;

    while let Some(p_idx) = cursor.find("<p ") {
        let after_p = &cursor[p_idx + 3..];
        let Some(gt_idx) = after_p.find('>') else {
            break;
        };
        let attrs = &after_p[..gt_idx];
        let inner_start = &after_p[gt_idx + 1..];
        let Some(end_p_idx) = inner_start.find("</p>") else {
            break;
        };
        let body = &inner_start[..end_p_idx];
        cursor = &inner_start[end_p_idx + 4..];

        let Some(begin_str) = extract_attr(attrs, "begin") else {
            continue;
        };
        let Some(time_ms) = parse_timestamp_to_ms(&begin_str) else {
            continue;
        };
        let end_ms = extract_attr(attrs, "end").and_then(|s| parse_timestamp_to_ms(&s));

        let mut words: Vec<LyricWord> = Vec::new();
        let mut text_acc = String::new();
        let mut romanized: Option<String> = None;
        let mut translated: Option<String> = None;

        if body.contains("<span") {
            let mut sc = body;
            while let Some(s_idx) = sc.find("<span") {
                let prefix = &sc[..s_idx];
                if !prefix.is_empty() && !prefix.contains('<') {
                    text_acc.push_str(prefix);
                }
                let after_s = &sc[s_idx + 5..];
                let Some(s_gt) = after_s.find('>') else {
                    break;
                };
                let s_attrs = &after_s[..s_gt];
                let s_inner = &after_s[s_gt + 1..];
                let Some(s_end) = s_inner.find("</span>") else {
                    break;
                };
                let raw_span_text = decode_xml_entities(&s_inner[..s_end]);
                sc = &s_inner[s_end + 7..];

                let role = extract_attr(s_attrs, "ttm:role").unwrap_or_default();
                if role == "x-roman" {
                    let r = raw_span_text.trim().to_string();
                    if !r.is_empty() {
                        romanized = Some(r);
                    }
                    continue;
                }
                if role == "x-translation" {
                    let t = raw_span_text.trim().to_string();
                    if !t.is_empty() {
                        translated = Some(t);
                    }
                    continue;
                }
                if let Some(sb) = extract_attr(s_attrs, "begin").and_then(|v| parse_timestamp_to_ms(&v)) {
                    let se = extract_attr(s_attrs, "end").and_then(|v| parse_timestamp_to_ms(&v));
                    has_syllables = true;
                    text_acc.push_str(&raw_span_text);
                    words.push(LyricWord {
                        time_ms: sb,
                        end_ms: se,
                        text: raw_span_text,
                    });
                } else {
                    text_acc.push_str(&raw_span_text);
                }
            }
            if !sc.is_empty() && !sc.contains('<') {
                text_acc.push_str(sc);
            }
        } else {
            text_acc = body.to_string();
        }

        let cleaned = decode_xml_entities(&text_acc)
            .split_whitespace()
            .collect::<Vec<_>>()
            .join(" ");
        if cleaned.is_empty() {
            continue;
        }
        lines.push(LyricLine {
            time_ms,
            end_ms,
            text: cleaned,
            words,
            romanized,
            translated,
        });
    }

    lines.sort_by_key(|l| l.time_ms);
    if lines.is_empty() {
        return ("plain".to_string(), Vec::new());
    }
    let sync = if has_syllables { "syllable" } else { "line" };
    (sync.to_string(), lines)
}

fn decode_base64(input: &str) -> Option<Vec<u8>> {
    let mut out = Vec::with_capacity(input.len() * 3 / 4);
    let mut buf: u32 = 0;
    let mut bits: u32 = 0;
    for b in input.bytes() {
        let val = match b {
            b'A'..=b'Z' => (b - b'A') as u32,
            b'a'..=b'z' => (b - b'a' + 26) as u32,
            b'0'..=b'9' => (b - b'0' + 52) as u32,
            b'+' => 62,
            b'/' => 63,
            b'=' => break,
            b'\r' | b'\n' | b' ' | b'\t' => continue,
            _ => return None,
        };
        buf = (buf << 6) | val;
        bits += 6;
        if bits >= 8 {
            bits -= 8;
            out.push(((buf >> bits) & 0xFF) as u8);
        }
    }
    Some(out)
}

fn hash_str(s: &str) -> u64 {
    let mut hasher = DefaultHasher::new();
    s.hash(&mut hasher);
    hasher.finish()
}

async fn curl_get(url: &str, headers: &[(&str, String)]) -> Option<Vec<u8>> {
    let mut cmd = Command::new("curl");
    cmd.args(["-fsSL", "--max-time", "6", "-A", "Senandung/3.5.3"]);
    for (k, v) in headers {
        cmd.arg("-H").arg(format!("{}: {}", k, v));
    }
    cmd.arg(url);
    let out = timeout(Duration::from_secs(7), cmd.output()).await.ok()?.ok()?;
    if !out.status.success() || out.stdout.is_empty() {
        return None;
    }
    Some(out.stdout)
}

async fn curl_post_json(url: &str, body: &str) -> Option<Vec<u8>> {
    let mut cmd = Command::new("curl");
    cmd.args([
        "-fsSL",
        "--max-time",
        "6",
        "-X",
        "POST",
        "-H",
        "Content-Type: application/json",
        "-A",
        "Senandung/3.5.3",
        "-d",
        body,
        url,
    ]);
    let out = timeout(Duration::from_secs(7), cmd.output()).await.ok()?.ok()?;
    if !out.status.success() || out.stdout.is_empty() {
        return None;
    }
    Some(out.stdout)
}

pub fn is_garbage_lyrics(lines: &[LyricLine], plain_text: Option<&str>) -> bool {
    let mut non_empty: Vec<String> = Vec::new();
    if !lines.is_empty() {
        for l in lines {
            let t = l.text.trim();
            if !t.is_empty() && !is_lrc_metadata_line(t) {
                non_empty.push(t.to_lowercase());
            }
        }
    } else if let Some(plain) = plain_text {
        for l in plain.lines() {
            let t = l.trim();
            if !t.is_empty() && !is_lrc_metadata_line(t) {
                non_empty.push(t.to_lowercase());
            }
        }
    }
    if non_empty.is_empty() {
        return true;
    }
    if non_empty.len() <= 3 {
        let joined = non_empty.join(" ");
        let has_metadata_marker = joined.contains("koleksi fisik")
            || joined.contains("format: mp3")
            || joined.contains("format: m4a")
            || joined.contains("format: wav")
            || joined.contains("format: flac")
            || joined.contains("format: ogg")
            || joined.contains("format: opus")
            || joined.contains("koleksi lokal stb")
            || joined.contains("koleksi stb");
        if has_metadata_marker {
            return true;
        }
    }
    false
}

pub fn estimate_line_timestamps(plain_text: &str, duration_sec: u64) -> Vec<LyricLine> {
    let cleaned = strip_lrc_metadata_lines(plain_text);
    let raw_lines: Vec<String> = cleaned
        .lines()
        .map(str::trim)
        .filter(|l| !l.is_empty())
        .map(ToString::to_string)
        .collect();
    if raw_lines.is_empty() || duration_sec == 0 {
        return Vec::new();
    }
    let total_ms = duration_sec.saturating_mul(1000);
    let intro_ms = (total_ms / 14).min(9_000);
    let outro_ms = (total_ms / 14).min(9_000);
    let usable_ms = total_ms.saturating_sub(intro_ms + outro_ms).max(3_000);

    let weights: Vec<u64> = raw_lines
        .iter()
        .map(|l| (l.chars().count() as u64).max(8))
        .collect();
    let sum_w: u64 = weights.iter().sum::<u64>().max(1);

    let mut out = Vec::with_capacity(raw_lines.len());
    let mut cursor = intro_ms;
    for (idx, text) in raw_lines.into_iter().enumerate() {
        let span = ((usable_ms as f64) * (weights[idx] as f64 / sum_w as f64)).round() as u64;
        let dur = span.max(900);
        let end = cursor.saturating_add(dur).min(total_ms);
        out.push(LyricLine {
            time_ms: cursor,
            end_ms: Some(end),
            text,
            words: Vec::new(),
            romanized: None,
            translated: None,
        });
        cursor = end;
    }
    out
}

fn try_local_lrc(
    track_path: &Path,
    duration_sec: u64,
) -> Option<(String, Vec<LyricLine>, Option<String>)> {
    let lrc_path = track_path.with_extension("lrc");
    if lrc_path.is_file() {
        if let Ok(raw) = std::fs::read_to_string(&lrc_path) {
            let (sync, lines) = parse_lrc(&raw);
            if !lines.is_empty() {
                if is_garbage_lyrics(&lines, None) {
                    return None;
                }
                return Some((sync, lines, None));
            }
            let cleaned = strip_lrc_metadata_lines(&raw);
            let trimmed = cleaned.trim();
            if !trimmed.is_empty() && !is_garbage_lyrics(&[], Some(trimmed)) {
                let est = estimate_line_timestamps(trimmed, duration_sec);
                if !est.is_empty() {
                    return Some(("estimated".to_string(), est, Some(trimmed.to_string())));
                }
                return Some(("plain".to_string(), Vec::new(), Some(trimmed.to_string())));
            }
        }
    }
    let txt_path = track_path.with_extension("txt");
    if txt_path.is_file() {
        if let Ok(raw) = std::fs::read_to_string(&txt_path) {
            let cleaned = strip_lrc_metadata_lines(&raw);
            let trimmed = cleaned.trim();
            if !trimmed.is_empty() && !is_garbage_lyrics(&[], Some(trimmed)) {
                let est = estimate_line_timestamps(trimmed, duration_sec);
                if !est.is_empty() {
                    return Some(("estimated".to_string(), est, Some(trimmed.to_string())));
                }
                return Some(("plain".to_string(), Vec::new(), Some(trimmed.to_string())));
            }
        }
    }
    None
}

fn parse_provider_payload(raw_bytes: &[u8]) -> Option<(String, Vec<LyricLine>, Option<String>)> {
    let text = std::str::from_utf8(raw_bytes).ok()?.trim();
    if text.is_empty() {
        return None;
    }
    if text.starts_with('<') && (text.contains("<tt") || text.contains("<p ")) {
        let (sync, lines) = parse_ttml(text);
        if !lines.is_empty() {
            return Some((sync, lines, None));
        }
    }
    if let Ok(val) = serde_json::from_str::<Value>(text) {
        if let Some(ttml) = val.get("ttml").and_then(|v| v.as_str()) {
            let (sync, lines) = parse_ttml(ttml);
            if !lines.is_empty() {
                return Some((sync, lines, None));
            }
        }
        if let Some(lyrics_str) = val
            .get("lyrics")
            .or_else(|| val.get("lrc"))
            .or_else(|| val.get("syncedLyrics"))
            .and_then(|v| v.as_str())
        {
            if lyrics_str.contains("<p ") {
                let (sync, lines) = parse_ttml(lyrics_str);
                if !lines.is_empty() {
                    return Some((sync, lines, None));
                }
            }
            let (sync, lines) = parse_lrc(lyrics_str);
            if !lines.is_empty() {
                return Some((sync, lines, None));
            }
            if !lyrics_str.trim().is_empty() {
                return Some(("plain".to_string(), Vec::new(), Some(lyrics_str.trim().to_string())));
            }
        }
        if let Some(arr) = val.get("lyrics").and_then(|v| v.as_array()) {
            let mut out_lines = Vec::new();
            let mut has_words = false;
            for item in arr {
                let text_str = item.get("text").and_then(|v| v.as_str()).unwrap_or("").trim();
                let t_ms = item.get("time").and_then(|v| v.as_u64()).unwrap_or(0);
                let dur = item.get("duration").and_then(|v| v.as_u64());
                if text_str.is_empty() {
                    continue;
                }
                let mut words = Vec::new();
                if let Some(syls) = item.get("syllabus").and_then(|v| v.as_array()) {
                    for s in syls {
                        if let Some(st) = s.get("text").and_then(|v| v.as_str()) {
                            let st_ms = s.get("time").and_then(|v| v.as_u64()).unwrap_or(t_ms);
                            let sd = s.get("duration").and_then(|v| v.as_u64());
                            words.push(LyricWord {
                                time_ms: st_ms,
                                end_ms: sd.map(|d| st_ms + d),
                                text: st.to_string(),
                            });
                            has_words = true;
                        }
                    }
                }
                out_lines.push(LyricLine {
                    time_ms: t_ms,
                    end_ms: dur.map(|d| t_ms + d),
                    text: text_str.to_string(),
                    words,
                    romanized: None,
                    translated: None,
                });
            }
            if !out_lines.is_empty() {
                return Some((
                    if has_words { "syllable" } else { "line" }.to_string(),
                    out_lines,
                    None,
                ));
            }
        }
        if let Some(plain) = val.get("plainLyrics").and_then(|v| v.as_str()) {
            if !plain.trim().is_empty() {
                return Some(("plain".to_string(), Vec::new(), Some(plain.trim().to_string())));
            }
        }
    }
    None
}

async fn fetch_better_lyrics(title: &str, artist: &str) -> Option<(String, Vec<LyricLine>, Option<String>)> {
    let mut headers = Vec::new();
    if let Ok(key) = std::env::var("SENANDUNG_BETTER_LYRICS_API_KEY") {
        if !key.trim().is_empty() {
            headers.push(("X-API-Key", key.trim().to_string()));
        }
    }
    let s = url_encode(title);
    let a = url_encode(artist);
    let urls = [
        format!("https://api.betterlyrics.org/getLyrics?s={}&a={}", s, a),
        format!("https://lyrics-api.boidu.dev/getLyrics?s={}&a={}", s, a),
    ];
    for url in urls {
        if let Some(bytes) = curl_get(&url, &headers).await {
            if let Some(parsed) = parse_provider_payload(&bytes) {
                return Some(parsed);
            }
        }
    }
    None
}

async fn fetch_unison(title: &str, artist: &str, duration_sec: u64) -> Option<(String, Vec<LyricLine>, Option<String>)> {
    let t = url_encode(title);
    let a = url_encode(artist);
    let dur_param = if duration_sec > 0 { format!("&duration={}", duration_sec) } else { String::new() };
    let urls = [
        format!("https://unison.betterlyrics.org/api/lyrics?title={}&artist={}{}", t, a, dur_param),
        format!("https://unison.boidu.dev/api/lyrics?title={}&artist={}{}", t, a, dur_param),
    ];
    for url in urls {
        if let Some(bytes) = curl_get(&url, &[]).await {
            if let Some(parsed) = parse_provider_payload(&bytes) {
                return Some(parsed);
            }
        }
    }
    None
}

async fn fetch_binilyrics(title: &str, artist: &str, duration_sec: u64) -> Option<(String, Vec<LyricLine>, Option<String>)> {
    let t = url_encode(title);
    let a = url_encode(artist);
    let dur_param = if duration_sec > 0 { format!("&duration={}", duration_sec) } else { String::new() };
    let urls = [
        format!("https://lyricsplus.binimum.org/v2/lyrics/get?title={}&artist={}{}", t, a, dur_param),
        format!("https://lyrics-api.binimum.org/getLyrics?s={}&a={}", t, a),
    ];
    for url in urls {
        if let Some(bytes) = curl_get(&url, &[]).await {
            if let Some(parsed) = parse_provider_payload(&bytes) {
                return Some(parsed);
            }
        }
    }
    None
}

fn candidate_dur_diff(item_dur_sec: Option<u64>, target_dur_sec: u64) -> u64 {
    if target_dur_sec == 0 {
        return 0;
    }
    item_dur_sec
        .map(|d| d.abs_diff(target_dur_sec))
        .unwrap_or(9_999)
}

pub fn pick_best_lrclib_candidate(
    items: &[Value],
    duration_sec: u64,
) -> Option<(String, Vec<LyricLine>, Option<String>)> {
    let mut scored_synced: Vec<(bool, u64, (String, Vec<LyricLine>, Option<String>))> = Vec::new();
    let mut scored_plain: Vec<(u64, (String, Vec<LyricLine>, Option<String>))> = Vec::new();

    for item in items.iter().take(10) {
        let cand_dur = item
            .get("duration")
            .and_then(|v| v.as_f64())
            .filter(|d| *d > 0.0)
            .map(|d| d.round() as u64);
        let diff = candidate_dur_diff(cand_dur, duration_sec);
        if let Ok(item_bytes) = serde_json::to_vec(item) {
            if let Some(parsed) = parse_provider_payload(&item_bytes) {
                if is_real_synced(&parsed.0) {
                    let far = duration_sec > 0 && diff > 25;
                    scored_synced.push((far, diff, parsed));
                } else {
                    scored_plain.push((diff, parsed));
                }
            }
        }
    }

    if !scored_synced.is_empty() {
        scored_synced.sort_by_key(|(far, diff, _)| (*far, *diff));
        return Some(scored_synced.remove(0).2);
    }
    if !scored_plain.is_empty() {
        scored_plain.sort_by_key(|(diff, _)| *diff);
        return Some(scored_plain.remove(0).1);
    }
    None
}

async fn fetch_lrclib(title: &str, artist: &str, duration_sec: u64) -> Option<(String, Vec<LyricLine>, Option<String>)> {
    let t = url_encode(title);
    let a = url_encode(artist);
    let mut plain_fallback: Option<(String, Vec<LyricLine>, Option<String>)> = None;
    if !artist.is_empty() {
        let mut get_url = format!("https://lrclib.net/api/get?track_name={}&artist_name={}", t, a);
        if duration_sec > 0 {
            get_url.push_str(&format!("&duration={}", duration_sec));
        }
        if let Some(bytes) = curl_get(&get_url, &[]).await {
            if let Some(parsed) = parse_provider_payload(&bytes) {
                if is_real_synced(&parsed.0) {
                    return Some(parsed);
                }
                plain_fallback = Some(parsed);
            }
        }
    }
    let q = url_encode(&format!("{} {}", artist, title).trim());
    let search_url = format!("https://lrclib.net/api/search?q={}", q);
    if let Some(bytes) = curl_get(&search_url, &[]).await {
        if let Ok(arr) = serde_json::from_slice::<Vec<Value>>(&bytes) {
            if let Some(best) = pick_best_lrclib_candidate(&arr, duration_sec) {
                if is_real_synced(&best.0) || plain_fallback.is_none() {
                    return Some(best);
                }
            }
        }
    }
    plain_fallback
}

async fn fetch_netease(
    title: &str,
    artist: &str,
    duration_sec: u64,
) -> Option<(String, Vec<LyricLine>, Option<String>)> {
    let q = url_encode(format!("{} {}", title, artist).trim());
    let search_url = format!("https://music.163.com/api/search/get/web?s={}&type=1&limit=5", q);
    let s_bytes = curl_get(&search_url, &[("Referer", "https://music.163.com".to_string())]).await?;
    let s_json: Value = serde_json::from_slice(&s_bytes).ok()?;
    let songs = s_json.pointer("/result/songs").and_then(|v| v.as_array())?;

    let mut ranked: Vec<(u64, u64)> = songs
        .iter()
        .take(5)
        .filter_map(|song| {
            let sid = song.get("id").and_then(|v| v.as_u64())?;
            let dur_s = song
                .get("duration")
                .and_then(|v| v.as_u64())
                .map(|ms| ms / 1000);
            Some((candidate_dur_diff(dur_s, duration_sec), sid))
        })
        .collect();
    ranked.sort_by_key(|(diff, _)| *diff);

    for (_, song_id) in ranked {
        let lyric_url = format!(
            "https://music.163.com/api/song/lyric?os=pc&id={}&lv=-1&tv=-1&rv=-1",
            song_id
        );
        let Some(l_bytes) = curl_get(&lyric_url, &[("Referer", "https://music.163.com".to_string())]).await else {
            continue;
        };
        let Ok(l_json) = serde_json::from_slice::<Value>(&l_bytes) else {
            continue;
        };
        let Some(raw_lrc) = l_json.pointer("/lrc/lyric").and_then(|v| v.as_str()) else {
            continue;
        };
        let (sync, mut lines) = parse_lrc(raw_lrc);
        if lines.is_empty() || !is_real_synced(&sync) {
            continue;
        }

        if let Some(t_lrc) = l_json.pointer("/tlyric/lyric").and_then(|v| v.as_str()) {
            let (_, t_lines) = parse_lrc(t_lrc);
            for line in &mut lines {
                if let Some(m) = t_lines.iter().find(|tl| tl.time_ms.abs_diff(line.time_ms) <= 800) {
                    if !m.text.is_empty() {
                        line.translated = Some(m.text.clone());
                    }
                }
            }
        }
        if let Some(r_lrc) = l_json.pointer("/romalrc/lyric").and_then(|v| v.as_str()) {
            let (_, r_lines) = parse_lrc(r_lrc);
            for line in &mut lines {
                if let Some(m) = r_lines.iter().find(|rl| rl.time_ms.abs_diff(line.time_ms) <= 800) {
                    if !m.text.is_empty() {
                        line.romanized = Some(m.text.clone());
                    }
                }
            }
        }
        return Some((sync, lines, None));
    }
    None
}

async fn fetch_kugou(title: &str, artist: &str, duration_sec: u64) -> Option<(String, Vec<LyricLine>, Option<String>)> {
    let q = url_encode(format!("{} {}", artist, title).trim());
    let dur_ms = duration_sec * 1000;
    let search_url = format!(
        "http://lyrics.kugou.com/search?ver=1&man=yes&client=pc&keyword={}&duration={}",
        q, dur_ms
    );
    let s_bytes = curl_get(&search_url, &[]).await?;
    let s_json: Value = serde_json::from_slice(&s_bytes).ok()?;
    let candidates = s_json.pointer("/candidates").and_then(|v| v.as_array())?;

    let mut ranked: Vec<(u64, &str, &str)> = candidates
        .iter()
        .take(5)
        .filter_map(|c| {
            let id = c.get("id").and_then(|v| v.as_str())?;
            let accesskey = c.get("accesskey").and_then(|v| v.as_str())?;
            let dur_s = c
                .get("duration")
                .and_then(|v| v.as_u64())
                .map(|ms| ms / 1000);
            Some((candidate_dur_diff(dur_s, duration_sec), id, accesskey))
        })
        .collect();
    ranked.sort_by_key(|(diff, _, _)| *diff);

    for (_, id, access_key) in ranked {
        let dl_url = format!(
            "http://lyrics.kugou.com/download?ver=1&client=pc&id={}&accesskey={}&fmt=lrc&charset=utf8",
            url_encode(id),
            url_encode(access_key)
        );
        let Some(dl_bytes) = curl_get(&dl_url, &[]).await else {
            continue;
        };
        let Ok(dl_json) = serde_json::from_slice::<Value>(&dl_bytes) else {
            continue;
        };
        let Some(b64) = dl_json.get("content").and_then(|v| v.as_str()) else {
            continue;
        };
        let Some(decoded) = decode_base64(b64) else {
            continue;
        };
        let Ok(raw_lrc) = String::from_utf8(decoded) else {
            continue;
        };
        let (sync, lines) = parse_lrc(&raw_lrc);
        if !lines.is_empty() && is_real_synced(&sync) {
            return Some((sync, lines, None));
        }
    }
    None
}

async fn fetch_qq_music(title: &str, artist: &str) -> Option<(String, Vec<LyricLine>, Option<String>)> {
    let q = url_encode(format!("{} {}", title, artist).trim());
    let search_url = format!(
        "https://c.y.qq.com/soso/fcgi-bin/client_search_cp?p=1&n=2&w={}&format=json",
        q
    );
    let s_bytes = curl_get(&search_url, &[("Referer", "https://y.qq.com/".to_string())]).await?;
    let s_json: Value = serde_json::from_slice(&s_bytes).ok()?;
    let song_mid = s_json.pointer("/data/song/list/0/songmid").and_then(|v| v.as_str())?;

    let lyric_url = format!(
        "https://c.y.qq.com/lyric/fcgi-bin/fcg_query_lyric_new.fcg?songmid={}&format=json&nobase64=0",
        url_encode(song_mid)
    );
    let l_bytes = curl_get(&lyric_url, &[("Referer", "https://y.qq.com/".to_string())]).await?;
    let l_json: Value = serde_json::from_slice(&l_bytes).ok()?;
    let b64 = l_json.get("lyric").and_then(|v| v.as_str())?;
    let decoded = decode_base64(b64)?;
    let raw_lrc = String::from_utf8(decoded).ok()?;
    let (sync, lines) = parse_lrc(&raw_lrc);
    if !lines.is_empty() {
        Some((sync, lines, None))
    } else {
        None
    }
}

fn extract_ytm_browse_id(next_json: &Value) -> Option<String> {
    let tabs = next_json
        .pointer("/contents/singleColumnMusicWatchNextResultsRenderer/tabbedRenderer/watchNextTabbedResultsRenderer/tabs")
        .and_then(|v| v.as_array())?;
    for tab in tabs {
        if let Some(id) = tab
            .pointer("/tabRenderer/endpoint/browseEndpoint/browseId")
            .and_then(|v| v.as_str())
        {
            if id.starts_with("MPLYt") {
                return Some(id.to_string());
            }
        }
    }
    None
}

fn parse_ytm_timed_lyrics(b_json: &Value) -> Vec<LyricLine> {
    let candidates = [
        "/contents/elementRenderer/newElement/type/componentType/model/timedLyricsModel/lyricsData/timedLyricsData",
        "/contents/sectionListRenderer/contents/0/timedLyricsShelfRenderer/contents",
    ];
    for ptr in candidates {
        if let Some(arr) = b_json.pointer(ptr).and_then(|v| v.as_array()) {
            let mut lines = Vec::new();
            for item in arr {
                let text = item
                    .get("lyricLine")
                    .and_then(|v| v.as_str())
                    .map(str::trim)
                    .unwrap_or("");
                if text.is_empty() {
                    continue;
                }
                let start_ms = item
                    .pointer("/cueRange/startTimeMilliseconds")
                    .and_then(|v| {
                        v.as_u64()
                            .or_else(|| v.as_str().and_then(|s| s.parse::<u64>().ok()))
                    });
                let end_ms = item
                    .pointer("/cueRange/endTimeMilliseconds")
                    .and_then(|v| {
                        v.as_u64()
                            .or_else(|| v.as_str().and_then(|s| s.parse::<u64>().ok()))
                    });
                if let Some(t_ms) = start_ms {
                    lines.push(LyricLine {
                        time_ms: t_ms,
                        end_ms,
                        text: text.to_string(),
                        words: Vec::new(),
                        romanized: None,
                        translated: None,
                    });
                }
            }
            if !lines.is_empty() {
                lines.sort_by_key(|l| l.time_ms);
                return lines;
            }
        }
    }
    Vec::new()
}

async fn fetch_youtube_music(
    youtube_id: &str,
    duration_sec: u64,
) -> Option<(String, Vec<LyricLine>, Option<String>)> {
    if youtube_id.is_empty() || youtube_id.starts_with("local_") {
        return None;
    }

    // 1. Try ANDROID_MUSIC for real synced timedLyricsData
    let android_next_body = serde_json::json!({
        "context": {
            "client": {
                "clientName": "ANDROID_MUSIC",
                "clientVersion": "7.21.50",
                "androidSdkVersion": 34,
                "hl": "id",
                "gl": "ID"
            }
        },
        "videoId": youtube_id
    });
    if let Some(next_bytes) = curl_post_json(
        "https://music.youtube.com/youtubei/v1/next?prettyPrint=false",
        &android_next_body.to_string(),
    )
    .await
    {
        if let Ok(next_json) = serde_json::from_slice::<Value>(&next_bytes) {
            if let Some(bid) = extract_ytm_browse_id(&next_json) {
                let android_browse_body = serde_json::json!({
                    "context": {
                        "client": {
                            "clientName": "ANDROID_MUSIC",
                            "clientVersion": "7.21.50",
                            "androidSdkVersion": 34,
                            "hl": "id",
                            "gl": "ID"
                        }
                    },
                    "browseId": bid
                });
                if let Some(b_bytes) = curl_post_json(
                    "https://music.youtube.com/youtubei/v1/browse?prettyPrint=false",
                    &android_browse_body.to_string(),
                )
                .await
                {
                    if let Ok(b_json) = serde_json::from_slice::<Value>(&b_bytes) {
                        let timed = parse_ytm_timed_lyrics(&b_json);
                        if !timed.is_empty() && !is_garbage_lyrics(&timed, None) {
                            return Some(("line".to_string(), timed, None));
                        }
                    }
                }
            }
        }
    }

    // 2. Fallback to WEB_REMIX plain lyrics (+ proportional line timing when duration known)
    let next_body = serde_json::json!({
        "context": {
            "client": {
                "clientName": "WEB_REMIX",
                "clientVersion": "1.20240724.00.00",
                "hl": "id",
                "gl": "ID"
            }
        },
        "videoId": youtube_id
    });
    let next_bytes = curl_post_json(
        "https://music.youtube.com/youtubei/v1/next?prettyPrint=false",
        &next_body.to_string(),
    )
    .await?;
    let next_json: Value = serde_json::from_slice(&next_bytes).ok()?;
    let bid = extract_ytm_browse_id(&next_json)?;
    let browse_body = serde_json::json!({
        "context": {
            "client": {
                "clientName": "WEB_REMIX",
                "clientVersion": "1.20240724.00.00",
                "hl": "id",
                "gl": "ID"
            }
        },
        "browseId": bid
    });
    let b_bytes = curl_post_json(
        "https://music.youtube.com/youtubei/v1/browse?prettyPrint=false",
        &browse_body.to_string(),
    )
    .await?;
    let b_json: Value = serde_json::from_slice(&b_bytes).ok()?;
    let runs = b_json
        .pointer("/contents/sectionListRenderer/contents/0/musicDescriptionShelfRenderer/description/runs")
        .and_then(|v| v.as_array())?;
    let mut text = String::new();
    for r in runs {
        if let Some(t) = r.get("text").and_then(|v| v.as_str()) {
            text.push_str(t);
        }
    }
    let clean = text.trim();
    if clean.is_empty() || is_garbage_lyrics(&[], Some(clean)) {
        return None;
    }
    let est = estimate_line_timestamps(clean, duration_sec);
    if !est.is_empty() {
        Some(("estimated".to_string(), est, Some(clean.to_string())))
    } else {
        Some(("plain".to_string(), Vec::new(), Some(clean.to_string())))
    }
}

pub async fn resolve_lyrics_for_track(
    state: &AppState,
    track_id: &str,
    title_override: Option<&str>,
    artist_override: Option<&str>,
    duration_override: Option<u64>,
    sources_param: Option<&str>,
    force_source: Option<&str>,
    bypass_cache: bool,
) -> LyricsResponse {
    let is_forced = force_source
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .is_some();
    let sources = parse_source_list(sources_param, force_source);
    let has_online_sources = sources.iter().any(|s| s != "local");
    let fingerprint = format!("{:x}", hash_str(&sources.join(",")));
    let cache_key = format!("{}|{}|{}", track_id, force_source.unwrap_or("auto"), fingerprint);

    if !bypass_cache {
        if let Ok(Some(bytes)) = state.db.get_cached_lyrics(&cache_key) {
            if let Ok(mut cached_resp) = serde_json::from_slice::<LyricsResponse>(&bytes) {
                let stale_meta = has_leaked_metadata_line(&cached_resp.lines);
                let stale_est = !is_forced && has_online_sources && !is_real_synced(&cached_resp.sync_type);
                if !stale_meta
                    && !stale_est
                    && !is_garbage_lyrics(&cached_resp.lines, cached_resp.plain_text.as_deref())
                {
                    cached_resp.cached = true;
                    return cached_resp;
                }
            }
        }
    }

    let db_track: Option<Track> = state.db.get_track(track_id).ok().flatten();
    let raw_title = title_override
        .filter(|s| !s.trim().is_empty())
        .or_else(|| db_track.as_ref().map(|t| t.title.as_str()))
        .unwrap_or("");
    let raw_artist = artist_override
        .filter(|s| !s.trim().is_empty())
        .or_else(|| db_track.as_ref().map(|t| t.artist.as_str()))
        .unwrap_or("");
    let duration_sec = duration_override
        .filter(|&d| d > 0)
        .or_else(|| db_track.as_ref().map(|t| t.duration_sec))
        .unwrap_or(0);
    let yt_id = db_track
        .as_ref()
        .map(|t| t.youtube_id.as_str())
        .unwrap_or(track_id);

    let (clean_title, clean_artist) = clean_lyrics_query(raw_title, raw_artist);
    let mut tried_sources: Vec<SourceAttempt> = Vec::new();
    let mut best_fallback: Option<(String, String, String, Vec<LyricLine>, Option<String>)> = None;

    for source_id in &sources {
        let sid = source_id.as_str();
        let label = source_label(sid).to_string();
        let res = match sid {
            "local" => db_track
                .as_ref()
                .and_then(|t| try_local_lrc(&t.file_path, duration_sec)),
            "better_lyrics" if !clean_title.is_empty() => {
                fetch_better_lyrics(&clean_title, &clean_artist).await
            }
            "unison" if !clean_title.is_empty() => {
                fetch_unison(&clean_title, &clean_artist, duration_sec).await
            }
            "binilyrics" if !clean_title.is_empty() => {
                fetch_binilyrics(&clean_title, &clean_artist, duration_sec).await
            }
            "lrclib" if !clean_title.is_empty() => {
                fetch_lrclib(&clean_title, &clean_artist, duration_sec).await
            }
            "netease" if !clean_title.is_empty() => {
                fetch_netease(&clean_title, &clean_artist, duration_sec).await
            }
            "kugou" if !clean_title.is_empty() => {
                fetch_kugou(&clean_title, &clean_artist, duration_sec).await
            }
            "qq_music" if !clean_title.is_empty() => {
                fetch_qq_music(&clean_title, &clean_artist).await
            }
            "youtube_music" => fetch_youtube_music(yt_id, duration_sec).await,
            _ => None,
        };

        if let Some((sync_type, lines, plain_text)) = res {
            if is_garbage_lyrics(&lines, plain_text.as_deref()) {
                tried_sources.push(SourceAttempt {
                    source_id: sid.to_string(),
                    label,
                    status: "miss".to_string(),
                });
                continue;
            }
            if is_forced || is_real_synced(&sync_type) {
                tried_sources.push(SourceAttempt {
                    source_id: sid.to_string(),
                    label: label.clone(),
                    status: "found".to_string(),
                });
                let resp = LyricsResponse {
                    track_id: track_id.to_string(),
                    source_id: sid.to_string(),
                    source_label: label,
                    sync_type: sync_type.clone(),
                    lines,
                    plain_text,
                    tried_sources,
                    cached: false,
                };
                if let Ok(bytes) = serde_json::to_vec(&resp) {
                    let _ = state.db.save_cached_lyrics(&cache_key, &bytes);
                }
                if !is_forced && sid != "local" && is_real_synced(&sync_type) {
                    if let Some(ref tr) = db_track {
                        let fp = tr.file_path.clone();
                        let should_upgrade = match try_local_lrc(&fp, duration_sec) {
                            Some((local_sync, _, _)) => !is_real_synced(&local_sync),
                            None => true,
                        };
                        if should_upgrade {
                            let tr_clone = tr.clone();
                            let resp_clone = resp.clone();
                            let _ = tokio::task::spawn_blocking(move || {
                                save_lyrics_sidecar(&tr_clone, &resp_clone)
                            })
                            .await;
                        }
                    }
                }
                return resp;
            }

            tried_sources.push(SourceAttempt {
                source_id: sid.to_string(),
                label: label.clone(),
                status: "fallback".to_string(),
            });
            if best_fallback
                .as_ref()
                .map(|b| sync_rank(&sync_type) > sync_rank(&b.2))
                .unwrap_or(true)
            {
                best_fallback = Some((sid.to_string(), label, sync_type, lines, plain_text));
            }
            continue;
        }

        tried_sources.push(SourceAttempt {
            source_id: sid.to_string(),
            label,
            status: "miss".to_string(),
        });
    }

    if let Some((sid, label, sync_type, lines, plain_text)) = best_fallback {
        let resp = LyricsResponse {
            track_id: track_id.to_string(),
            source_id: sid,
            source_label: label,
            sync_type,
            lines,
            plain_text,
            tried_sources,
            cached: false,
        };
        if let Ok(bytes) = serde_json::to_vec(&resp) {
            let _ = state.db.save_cached_lyrics(&cache_key, &bytes);
        }
        return resp;
    }

    LyricsResponse {
        track_id: track_id.to_string(),
        source_id: "none".to_string(),
        source_label: "Tidak Ditemukan".to_string(),
        sync_type: "none".to_string(),
        lines: Vec::new(),
        plain_text: None,
        tried_sources,
        cached: false,
    }
}

pub async fn translate_and_romanize_lines(
    state: &AppState,
    req: &TranslateLyricsRequest,
) -> TranslateLyricsResponse {
    let target = req.target_lang.trim();
    let safe_target = if target.is_empty() { "id" } else { target };
    let joined_sample = req.lines.join("\n");
    let cache_key = format!(
        "{}|{}|{}|{:x}",
        req.track_id,
        safe_target,
        req.lines.len(),
        hash_str(&joined_sample)
    );

    if let Ok(Some(bytes)) = state.db.get_cached_translation(&cache_key) {
        if let Ok(mut cached_resp) = serde_json::from_slice::<TranslateLyricsResponse>(&bytes) {
            cached_resp.cached = true;
            return cached_resp;
        }
    }

    let mut translations: Vec<Option<String>> = vec![None; req.lines.len()];
    let mut romanizations: Vec<Option<String>> = vec![None; req.lines.len()];

    // Chunk lines to stay safely within GET URL limits
    let mut start = 0usize;
    while start < req.lines.len() {
        let mut end = start;
        let mut chars = 0usize;
        while end < req.lines.len() && (end == start || chars + req.lines[end].len() + 1 < 900) {
            chars += req.lines[end].len() + 1;
            end += 1;
        }

        let chunk = req.lines[start..end].join("\n");
        let encoded = url_encode(&chunk);
        let url = format!(
            "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl={}&dt=t&dt=rm&q={}",
            url_encode(safe_target),
            encoded
        );

        if let Some(bytes) = curl_get(&url, &[]).await {
            if let Ok(val) = serde_json::from_slice::<Value>(&bytes) {
                if let Some(segs) = val.get(0).and_then(|v| v.as_array()) {
                    let mut full_trans = String::new();
                    let mut full_roma = String::new();
                    for seg in segs {
                        if let Some(t) = seg.get(0).and_then(|v| v.as_str()) {
                            full_trans.push_str(t);
                        }
                        if let Some(rm) = seg.get(3).and_then(|v| v.as_str()) {
                            if !full_roma.is_empty() {
                                full_roma.push('\n');
                            }
                            full_roma.push_str(rm);
                        }
                    }

                    if req.need_translation && !full_trans.is_empty() {
                        for (offset, line) in full_trans.lines().enumerate() {
                            if start + offset < end && !line.trim().is_empty() {
                                translations[start + offset] = Some(line.trim().to_string());
                            }
                        }
                    }
                    if req.need_romanization && !full_roma.is_empty() {
                        for (offset, line) in full_roma.lines().enumerate() {
                            if start + offset < end && !line.trim().is_empty() {
                                romanizations[start + offset] = Some(line.trim().to_string());
                            }
                        }
                    }
                }
            }
        }
        start = end;
    }

    let resp = TranslateLyricsResponse {
        translations,
        romanizations,
        provider: "Google Translate".to_string(),
        cached: false,
    };
    if resp.translations.iter().any(|x| x.is_some()) || resp.romanizations.iter().any(|x| x.is_some()) {
        if let Ok(bytes) = serde_json::to_vec(&resp) {
            let _ = state.db.save_cached_translation(&cache_key, &bytes);
        }
    }
    resp
}

fn format_ms_lrc(ms: u64) -> String {
    let total_cs = ms / 10;
    let cs = total_cs % 100;
    let total_sec = total_cs / 100;
    let sec = total_sec % 60;
    let min = total_sec / 60;
    format!("{:02}:{:02}.{:02}", min, sec, cs)
}

pub fn format_lyrics_as_lrc(resp: &LyricsResponse, title: &str, artist: &str) -> Option<String> {
    if is_garbage_lyrics(&resp.lines, resp.plain_text.as_deref()) {
        return None;
    }
    let mut out = String::new();
    if !title.trim().is_empty() {
        out.push_str(&format!("[ti:{}]\n", title.trim()));
    }
    if !artist.trim().is_empty() {
        out.push_str(&format!("[ar:{}]\n", artist.trim()));
    }
    out.push_str(&format!("[by:Senandung ({})]\n", resp.source_label));

    let is_real_synced = matches!(resp.sync_type.as_str(), "line" | "word" | "syllable");
    if is_real_synced && !resp.lines.is_empty() {
        for line in &resp.lines {
            let line_ts = format_ms_lrc(line.time_ms);
            if !line.words.is_empty() {
                let mut body = String::new();
                for w in &line.words {
                    body.push_str(&format!("<{}>{}", format_ms_lrc(w.time_ms), w.text));
                }
                out.push_str(&format!("[{}]{}\n", line_ts, body));
            } else {
                out.push_str(&format!("[{}]{}\n", line_ts, line.text));
            }
        }
        return Some(out);
    }

    if let Some(plain) = resp.plain_text.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
        out.push_str(plain);
        out.push('\n');
        return Some(out);
    }

    if !resp.lines.is_empty() {
        for line in &resp.lines {
            if !line.text.trim().is_empty() {
                out.push_str(line.text.trim());
                out.push('\n');
            }
        }
        return Some(out);
    }
    None
}

pub fn save_lyrics_sidecar(track: &Track, resp: &LyricsResponse) -> bool {
    let Some(content) = format_lyrics_as_lrc(resp, &track.title, &track.artist) else {
        return false;
    };
    let lrc_path = track.file_path.with_extension("lrc");
    let tmp_path = track.file_path.with_extension("lrc.tmp");
    if let Some(parent) = lrc_path.parent() {
        let _ = std::fs::create_dir_all(parent);
    }
    if std::fs::write(&tmp_path, content.as_bytes()).is_err() {
        return false;
    }
    if std::fs::rename(&tmp_path, &lrc_path).is_err() {
        let _ = std::fs::remove_file(&tmp_path);
        return false;
    }
    true
}

pub fn load_track_lyrics_meta(state: &AppState, track_id: &str) -> Option<TrackLyricsMeta> {
    let bytes = state.db.get_lyrics_meta(track_id).ok().flatten()?;
    serde_json::from_slice(&bytes).ok()
}

pub fn save_track_lyrics_meta(state: &AppState, track_id: &str, meta: &TrackLyricsMeta) {
    if let Ok(bytes) = serde_json::to_vec(meta) {
        let _ = state.db.save_lyrics_meta(track_id, &bytes);
    }
}

pub fn get_lyrics_library_summary(state: &AppState) -> LyricsLibrarySummary {
    let tracks = state.db.list_all_tracks().unwrap_or_default();
    let meta_map = state.db.list_all_lyrics_meta().unwrap_or_default();
    let mut has_lyrics = 0usize;
    let mut no_lyrics = 0usize;
    let mut pending = 0usize;

    for t in &tracks {
        if let Some(raw) = meta_map.get(&t.id) {
            if let Ok(m) = serde_json::from_slice::<TrackLyricsMeta>(raw) {
                match m.status.as_str() {
                    "has_lyrics" => has_lyrics += 1,
                    "no_lyrics" => no_lyrics += 1,
                    _ => pending += 1,
                }
                continue;
            }
        }
        if try_local_lrc(&t.file_path, t.duration_sec).is_some() {
            has_lyrics += 1;
        } else {
            pending += 1;
        }
    }

    LyricsLibrarySummary {
        total: tracks.len(),
        has_lyrics,
        no_lyrics,
        pending,
        scanning: is_backfill_running(),
    }
}

/// Fetches lyrics for a track using the default order (YouTube Music #1 online),
/// saves a sidecar `.lrc` beside the audio file, and records status with up to `max_attempts`.
pub async fn fetch_and_persist_track_lyrics(
    state: &AppState,
    track: &Track,
    max_attempts: u8,
    existing_attempts: u8,
) -> TrackLyricsMeta {
    let now_ms = crate::core::sync::current_epoch_ms();
    let file_path_clone = track.file_path.clone();
    let dur = track.duration_sec;
    let local_valid = tokio::task::spawn_blocking(move || try_local_lrc(&file_path_clone, dur))
        .await
        .ok()
        .flatten();
    let local_sync_fallback = local_valid.as_ref().map(|(s, _, _)| s.clone());
    if let Some((sync_type, _, _)) = local_valid {
        if is_real_synced(&sync_type) {
            let meta = TrackLyricsMeta {
                status: "has_lyrics".to_string(),
                attempts: existing_attempts,
                source_id: Some("local".to_string()),
                sync_type: Some(sync_type),
                last_checked_ms: now_ms,
            };
            save_track_lyrics_meta(state, &track.id, &meta);
            return meta;
        }
    }

    let online_sources = DEFAULT_SOURCE_ORDER
        .iter()
        .copied()
        .filter(|s| *s != "local")
        .collect::<Vec<_>>()
        .join(",");

    let mut attempts = existing_attempts;
    let limit = max_attempts.max(1);
    while attempts < limit {
        attempts = attempts.saturating_add(1);
        let resp = resolve_lyrics_for_track(
            state,
            &track.id,
            Some(&track.title),
            Some(&track.artist),
            Some(track.duration_sec),
            Some(&online_sources),
            None,
            true,
        )
        .await;

        if resp.sync_type != "none" && !is_garbage_lyrics(&resp.lines, resp.plain_text.as_deref()) {
            let track_clone = track.clone();
            let resp_clone = resp.clone();
            let saved = tokio::task::spawn_blocking(move || save_lyrics_sidecar(&track_clone, &resp_clone))
                .await
                .unwrap_or(false);
            if saved {
                let _ = state.db.clear_cached_lyrics_for_track(&track.id);
            }
            let meta = TrackLyricsMeta {
                status: "has_lyrics".to_string(),
                attempts,
                source_id: Some(resp.source_id),
                sync_type: Some(resp.sync_type),
                last_checked_ms: crate::core::sync::current_epoch_ms(),
            };
            save_track_lyrics_meta(state, &track.id, &meta);
            return meta;
        }

        if attempts < limit {
            tokio::time::sleep(Duration::from_millis(1200)).await;
        }
    }

    let meta = if let Some(fallback_sync) = local_sync_fallback {
        TrackLyricsMeta {
            status: "has_lyrics".to_string(),
            attempts,
            source_id: Some("local".to_string()),
            sync_type: Some(fallback_sync),
            last_checked_ms: crate::core::sync::current_epoch_ms(),
        }
    } else {
        TrackLyricsMeta {
            status: "no_lyrics".to_string(),
            attempts,
            source_id: None,
            sync_type: None,
            last_checked_ms: crate::core::sync::current_epoch_ms(),
        }
    };
    save_track_lyrics_meta(state, &track.id, &meta);
    meta
}

pub fn trigger_lyrics_backfill(state: AppState, reset_failed: bool) -> bool {
    if BACKFILL_RUNNING
        .compare_exchange(
            false,
            true,
            std::sync::atomic::Ordering::SeqCst,
            std::sync::atomic::Ordering::SeqCst,
        )
        .is_err()
    {
        return false;
    }

    tokio::spawn(async move {
        let tracks = state.db.list_all_tracks().unwrap_or_default();
        for track in tracks {
            if !track.file_path.exists() {
                continue;
            }
            let existing = load_track_lyrics_meta(&state, &track.id);
            if !reset_failed {
                if let Some(ref m) = existing {
                    if m.status == "no_lyrics" && m.attempts >= 2 {
                        continue;
                    }
                    if m.status == "has_lyrics" {
                        let fp = track.file_path.clone();
                        let d = track.duration_sec;
                        let still_synced = tokio::task::spawn_blocking(move || {
                            try_local_lrc(&fp, d)
                                .map(|(s, _, _)| is_real_synced(&s))
                                .unwrap_or(false)
                        })
                        .await
                        .unwrap_or(false);
                        if still_synced || m.attempts >= 2 {
                            continue;
                        }
                    }
                }
            } else if let Some(ref m) = existing {
                if m.status == "has_lyrics" {
                    let fp = track.file_path.clone();
                    let d = track.duration_sec;
                    let still_synced = tokio::task::spawn_blocking(move || {
                        try_local_lrc(&fp, d)
                            .map(|(s, _, _)| is_real_synced(&s))
                            .unwrap_or(false)
                    })
                    .await
                    .unwrap_or(false);
                    if still_synced {
                        continue;
                    }
                }
            }

            let prev_attempts = if reset_failed {
                0
            } else {
                existing.map(|m| m.attempts).unwrap_or(0)
            };
            let _ = fetch_and_persist_track_lyrics(&state, &track, 2, prev_attempts).await;
            // Polite delay so low-power STB/SBC CPUs stay responsive.
            tokio::time::sleep(Duration::from_millis(1800)).await;
        }
        BACKFILL_RUNNING.store(false, std::sync::atomic::Ordering::SeqCst);
    });
    true
}

pub fn spawn_lyrics_backfill_worker(state: AppState) {
    tokio::spawn(async move {
        tokio::time::sleep(Duration::from_secs(6)).await;
        let _ = trigger_lyrics_backfill(state, false);
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_clean_lyrics_query_strips_noise() {
        let (t, a) = clean_lyrics_query(
            "Coboy Junior - Eeeaa (Official Lyric Video) | Lirik",
            "Musik Berisik",
        );
        assert_eq!(a, "Coboy Junior");
        assert_eq!(t, "Eeeaa");

        let (t2, a2) = clean_lyrics_query("Pelanggaran (Official Music Video)", "Guyon Waton");
        assert_eq!(a2, "Guyon Waton");
        assert_eq!(t2, "Pelanggaran");
    }

    #[test]
    fn test_parse_lrc_standard_and_enhanced() {
        let raw = "[ti:Senja]\n[00:01.50]Halo dunia\n[00:05.00]<00:05.00>Sing <00:05.50>wis <00:06.10>nompo\n";
        let (sync, lines) = parse_lrc(raw);
        assert_eq!(sync, "word");
        assert_eq!(lines.len(), 2);
        assert_eq!(lines[0].time_ms, 1500);
        assert_eq!(lines[0].text, "Halo dunia");
        assert_eq!(lines[1].time_ms, 5000);
        assert_eq!(lines[1].words.len(), 3);
        assert_eq!(lines[1].words[0].text.trim(), "Sing");
        assert_eq!(lines[1].words[1].time_ms, 5500);
    }

    #[test]
    fn test_parse_ttml_syllable_and_roles() {
        let xml = r#"<tt><body><div><p begin="00:01.000" end="00:04.000"><span begin="00:01.000" end="00:02.000">Ko</span><span begin="00:02.000" end="00:03.500">yo</span><span ttm:role="x-translation">Seperti</span></p></div></body></tt>"#;
        let (sync, lines) = parse_ttml(xml);
        assert_eq!(sync, "syllable");
        assert_eq!(lines.len(), 1);
        assert_eq!(lines[0].time_ms, 1000);
        assert_eq!(lines[0].words.len(), 2);
        assert_eq!(lines[0].translated.as_deref(), Some("Seperti"));
    }

    #[test]
    fn test_base64_and_local_lrc_lookup() {
        assert_eq!(
            String::from_utf8(decode_base64("SGFsbyBTZW5hbmR1bmc=").unwrap()).unwrap(),
            "Halo Senandung"
        );
        let tmp = tempfile::tempdir().unwrap();
        let audio = tmp.path().join("song.wav");
        let lrc = tmp.path().join("song.lrc");
        std::fs::write(&audio, b"RIFF").unwrap();
        std::fs::write(&lrc, "[00:00.50]Embun pagi menyapa\n").unwrap();
        let (sync, lines, _) = try_local_lrc(&audio, 180).unwrap();
        assert_eq!(sync, "line");
        assert_eq!(lines.len(), 1);
        assert_eq!(lines[0].text, "Embun pagi menyapa");
    }

    #[test]
    fn test_garbage_lrc_filtered_and_default_order() {
        assert_eq!(DEFAULT_SOURCE_ORDER[0], "local");
        assert_eq!(DEFAULT_SOURCE_ORDER[1], "youtube_music");
        let tmp = tempfile::tempdir().unwrap();
        let audio = tmp.path().join("kok_iso_yo.mp3");
        let lrc = tmp.path().join("kok_iso_yo.lrc");
        std::fs::write(&audio, b"ID3").unwrap();
        std::fs::write(
            &lrc,
            "[00:00.00]GuyonWaton Official - Kok Iso Yo? (Official Music Video)\n[00:05.00]Format: MP3 (Koleksi Fisik STB)\n",
        )
        .unwrap();
        assert!(try_local_lrc(&audio, 240).is_none());
    }

    #[test]
    fn test_estimate_timestamps_and_ytm_timed_parser() {
        let est = estimate_line_timestamps("Tolong kasih tau saya\nAku menunggu di sini", 120);
        assert_eq!(est.len(), 2);
        assert!(est[0].time_ms > 0);
        assert!(est[1].time_ms > est[0].time_ms);

        let ytm_payload = serde_json::json!({
            "contents": {
                "sectionListRenderer": {
                    "contents": [{
                        "timedLyricsShelfRenderer": {
                            "contents": [
                                { "lyricLine": "Baris satu", "cueRange": { "startTimeMilliseconds": "1200", "endTimeMilliseconds": "3500" } },
                                { "lyricLine": "Baris dua", "cueRange": { "startTimeMilliseconds": "3600", "endTimeMilliseconds": "6000" } }
                            ]
                        }
                    }]
                }
            }
        });
        let timed = parse_ytm_timed_lyrics(&ytm_payload);
        assert_eq!(timed.len(), 2);
        assert_eq!(timed[0].time_ms, 1200);
        assert_eq!(timed[1].end_ms, Some(6000));
    }

    #[test]
    fn test_strip_lrc_metadata_and_estimated_never_leaks_ti_tag() {
        let tmp = tempfile::tempdir().unwrap();
        let audio = tmp.path().join("pisah.wav");
        let lrc = tmp.path().join("pisah.lrc");
        std::fs::write(&audio, b"RIFF").unwrap();
        std::fs::write(
            &lrc,
            "[ti:Pisah (Official Music Video)]\n[ar:GuyonWaton Official]\n[by:Senandung]\nBaris satu lagu\nBaris dua lagu\n",
        )
        .unwrap();
        let (sync, lines, plain) = try_local_lrc(&audio, 180).unwrap();
        assert_eq!(sync, "estimated");
        assert_eq!(lines.len(), 2);
        assert_eq!(lines[0].text, "Baris satu lagu");
        assert_eq!(lines[1].text, "Baris dua lagu");
        assert!(!plain.unwrap().contains("[ti:"));
    }

    #[test]
    fn test_parse_lrc_offset_direction() {
        let raw = "[offset:500]\n[00:02.00]Halo sinkron\n[00:00.20]Awal\n";
        let (sync, lines) = parse_lrc(raw);
        assert_eq!(sync, "line");
        assert_eq!(lines.len(), 2);
        // [00:00.20] - 500ms clamps to 0, [00:02.00] - 500ms = 1500ms
        assert_eq!(lines[0].time_ms, 0);
        assert_eq!(lines[1].time_ms, 1500);
    }

    #[test]
    fn test_lrclib_candidate_scoring_prefers_synced_and_closest_duration() {
        let items = vec![
            serde_json::json!({
                "duration": 200.0,
                "plainLyrics": "Plain only match"
            }),
            serde_json::json!({
                "duration": 290.0,
                "syncedLyrics": "[00:01.00]Far duration MV"
            }),
            serde_json::json!({
                "duration": 203.0,
                "syncedLyrics": "[00:01.00]Closest synced match"
            }),
        ];
        let (sync, lines, _) = pick_best_lrclib_candidate(&items, 200).unwrap();
        assert_eq!(sync, "line");
        assert_eq!(lines[0].text, "Closest synced match");
    }
}
