use std::collections::{HashMap, HashSet};
use std::env;
use std::fs;
use std::net::{IpAddr, SocketAddr, TcpListener};
use std::path::{Path, PathBuf};

use crate::core::db::Database;
use crate::core::state::Track;
use crate::core::sync::current_epoch_ms;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CliAction {
    Run,
    ShowHelp,
    ShowVersion,
    CheckEnvironment,
    ResetAdmin,
}

#[derive(Debug, Clone)]
pub struct AppConfig {
    pub host: String,
    pub port: u16,
    pub data_dir: PathBuf,
    pub primary_music_dir: PathBuf,
    pub fallback_music_dir: PathBuf,
    pub music_dir_explicit: bool,
    pub cache_dir: PathBuf,
    pub log_file: bool,
    pub log_dir: PathBuf,
    pub arch: String,
    pub thumb_cache_mb: u64,
    pub admin_pin_seed: Option<String>,
    pub recovery_question_seed: Option<String>,
    pub recovery_answer_seed: Option<String>,
    pub yt_cookies_file: Option<PathBuf>,
    pub env_file_used: Option<PathBuf>,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct StorageStatus {
    pub active_path: PathBuf,
    pub is_fallback: bool,
    pub primary_configured: PathBuf,
}

pub fn parse_env_file(path: &Path) -> HashMap<String, String> {
    let mut map = HashMap::new();
    let Ok(content) = fs::read_to_string(path) else {
        return map;
    };

    for raw_line in content.lines() {
        let mut line = raw_line.trim();
        if line.is_empty() || line.starts_with('#') {
            continue;
        }
        if let Some(stripped) = line.strip_prefix("export ") {
            line = stripped.trim();
        }
        let Some((key_raw, val_raw)) = line.split_once('=') else {
            continue;
        };
        let key = key_raw.trim();
        if key.is_empty() {
            continue;
        }
        let mut val = val_raw.trim();
        if val.len() >= 2
            && ((val.starts_with('"') && val.ends_with('"'))
                || (val.starts_with('\'') && val.ends_with('\'')))
        {
            val = &val[1..val.len() - 1];
        } else if let Some(comment_idx) = val.find(" #") {
            val = val[..comment_idx].trim();
        }
        map.insert(key.to_string(), val.to_string());
    }
    map
}

fn is_running_as_root() -> bool {
    if let Ok(status) = fs::read_to_string("/proc/self/status") {
        for line in status.lines() {
            if let Some(rest) = line.strip_prefix("Uid:") {
                if let Some(first) = rest.split_whitespace().next() {
                    return first == "0";
                }
            }
        }
    }
    false
}

fn valid_home_dir(os_env: &HashMap<String, String>) -> Option<PathBuf> {
    let home = os_env.get("HOME").map(|s| s.trim()).filter(|s| !s.is_empty())?;
    let p = PathBuf::from(home);
    if p != Path::new("/") && p.is_dir() {
        Some(p)
    } else {
        None
    }
}

fn get_env_value(
    keys: &[&str],
    os_env: &HashMap<String, String>,
    file_env: &HashMap<String, String>,
) -> Option<String> {
    for &k in keys {
        if let Some(v) = os_env.get(k) {
            if !v.trim().is_empty() {
                return Some(v.trim().to_string());
            }
        }
    }
    for &k in keys {
        if let Some(v) = file_env.get(k) {
            if !v.trim().is_empty() {
                return Some(v.trim().to_string());
            }
        }
    }
    None
}

impl AppConfig {
    #[allow(dead_code)]
    pub fn from_env_and_args() -> Self {
        Self::parse_cli_and_config().1
    }

    pub fn parse_cli_and_config() -> (CliAction, Self) {
        let args: Vec<String> = env::args().collect();
        let os_env: HashMap<String, String> = env::vars().collect();
        Self::parse_cli_and_config_from(&args, &os_env, is_running_as_root())
    }

    pub fn parse_cli_and_config_from(
        args: &[String],
        os_env: &HashMap<String, String>,
        is_root: bool,
    ) -> (CliAction, Self) {
        let mut action = CliAction::Run;

        let mut cli_host: Option<String> = None;
        let mut cli_port: Option<u16> = None;
        let mut cli_data_dir: Option<PathBuf> = None;
        let mut cli_music_dir: Option<PathBuf> = None;
        let mut cli_fallback_music_dir: Option<PathBuf> = None;
        let mut cli_cache_dir: Option<PathBuf> = None;
        let mut cli_log_dir: Option<PathBuf> = None;
        let mut cli_log_file = false;
        let mut cli_admin_pin: Option<String> = None;
        let mut cli_cookies_file: Option<PathBuf> = None;
        let mut cli_env_file: Option<PathBuf> = None;

        let mut i = 1;
        while i < args.len() {
            let arg = args[i].as_str();
            match arg {
                "-h" | "--help" => {
                    action = CliAction::ShowHelp;
                }
                "-V" | "--version" => {
                    action = CliAction::ShowVersion;
                }
                "--check" | "check" | "doctor" => {
                    action = CliAction::CheckEnvironment;
                }
                "--reset-admin" => {
                    action = CliAction::ResetAdmin;
                }
                "--log-file" => {
                    cli_log_file = true;
                }
                "--host" | "-H" if i + 1 < args.len() => {
                    cli_host = Some(args[i + 1].clone());
                    i += 1;
                }
                "--port" | "-port" | "-p" if i + 1 < args.len() => {
                    if let Ok(p) = args[i + 1].parse::<u16>() {
                        cli_port = Some(p);
                    }
                    i += 1;
                }
                "--data-dir" | "-data-dir" | "-d" if i + 1 < args.len() => {
                    cli_data_dir = Some(PathBuf::from(&args[i + 1]));
                    i += 1;
                }
                "--music-dir" | "-music-dir" | "-m" if i + 1 < args.len() => {
                    cli_music_dir = Some(PathBuf::from(&args[i + 1]));
                    i += 1;
                }
                "--fallback-music-dir" if i + 1 < args.len() => {
                    cli_fallback_music_dir = Some(PathBuf::from(&args[i + 1]));
                    i += 1;
                }
                "--cache-dir" if i + 1 < args.len() => {
                    cli_cache_dir = Some(PathBuf::from(&args[i + 1]));
                    i += 1;
                }
                "--log-dir" if i + 1 < args.len() => {
                    cli_log_dir = Some(PathBuf::from(&args[i + 1]));
                    i += 1;
                }
                "--env-file" | "--config" if i + 1 < args.len() => {
                    cli_env_file = Some(PathBuf::from(&args[i + 1]));
                    i += 1;
                }
                "--admin-pin" if i + 1 < args.len() => {
                    cli_admin_pin = Some(args[i + 1].clone());
                    i += 1;
                }
                "--cookies" if i + 1 < args.len() => {
                    cli_cookies_file = Some(PathBuf::from(&args[i + 1]));
                    i += 1;
                }
                _ => {
                    if let Some((flag, val)) = arg.split_once('=') {
                        match flag {
                            "--host" => cli_host = Some(val.to_string()),
                            "--port" | "-port" => {
                                if let Ok(p) = val.parse::<u16>() {
                                    cli_port = Some(p);
                                }
                            }
                            "--data-dir" | "-data-dir" => cli_data_dir = Some(PathBuf::from(val)),
                            "--music-dir" | "-music-dir" => cli_music_dir = Some(PathBuf::from(val)),
                            "--fallback-music-dir" => {
                                cli_fallback_music_dir = Some(PathBuf::from(val))
                            }
                            "--cache-dir" => cli_cache_dir = Some(PathBuf::from(val)),
                            "--log-dir" => cli_log_dir = Some(PathBuf::from(val)),
                            "--env-file" | "--config" => cli_env_file = Some(PathBuf::from(val)),
                            "--admin-pin" => cli_admin_pin = Some(val.to_string()),
                            "--cookies" => cli_cookies_file = Some(PathBuf::from(val)),
                            _ => {}
                        }
                    }
                }
            }
            i += 1;
        }

        // Resolve .env file path
        let home_dir = valid_home_dir(os_env);
        let xdg_config_home = os_env
            .get("XDG_CONFIG_HOME")
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
            .map(PathBuf::from)
            .or_else(|| home_dir.as_ref().map(|h| h.join(".config")));

        let env_file_candidate = if let Some(explicit) = cli_env_file.clone() {
            if !explicit.exists() {
                eprintln!("[WARN] File konfigurasi tidak ditemukan: {}", explicit.display());
            }
            Some(explicit)
        } else if let Some(env_path) = os_env
            .get("SENANDUNG_ENV_FILE")
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
        {
            Some(PathBuf::from(env_path))
        } else {
            let system_env = PathBuf::from("/etc/senandung/senandung.env");
            let user_env = xdg_config_home.as_ref().map(|c| c.join("senandung/config.env"));

            if is_root {
                if system_env.is_file() {
                    Some(system_env)
                } else {
                    user_env.filter(|p| p.is_file())
                }
            } else if let Some(ref u) = user_env.as_ref().filter(|p| p.is_file()) {
                Some((*u).clone())
            } else if system_env.is_file() {
                Some(system_env)
            } else {
                None
            }
        };

        let (env_file_used, file_env) = match env_file_candidate {
            Some(p) if p.is_file() => {
                let parsed = parse_env_file(&p);
                (Some(p), parsed)
            }
            _ => (None, HashMap::new()),
        };

        let host = cli_host
            .or_else(|| get_env_value(&["HOST", "SENANDUNG_HOST"], os_env, &file_env))
            .unwrap_or_else(|| "0.0.0.0".to_string());

        let port = cli_port
            .or_else(|| {
                get_env_value(&["PORT", "SENANDUNG_PORT"], os_env, &file_env)
                    .and_then(|v| v.parse::<u16>().ok())
            })
            .unwrap_or(8989);

        // Data directory resolution
        let resolved_data_dir = if let Some(d) = cli_data_dir {
            let _ = fs::create_dir_all(&d);
            d
        } else if let Some(env_data) = get_env_value(&["DATA_DIR", "SENANDUNG_DATA_DIR"], os_env, &file_env) {
            let p = PathBuf::from(env_data);
            let _ = fs::create_dir_all(&p);
            p
        } else if let Some(state_dir) = get_env_value(&["STATE_DIRECTORY"], os_env, &file_env) {
            let candidates: Vec<PathBuf> = state_dir
                .split(':')
                .filter(|s| !s.trim().is_empty())
                .map(PathBuf::from)
                .collect();
            resolve_first_writable_dir(&candidates)
        } else {
            let mut data_candidates: Vec<PathBuf> = Vec::new();
            data_candidates.push(PathBuf::from("/var/lib/senandung"));
            if !is_root {
                let xdg_data = os_env
                    .get("XDG_DATA_HOME")
                    .map(|s| s.trim())
                    .filter(|s| !s.is_empty())
                    .map(PathBuf::from)
                    .or_else(|| home_dir.as_ref().map(|h| h.join(".local/share")));
                if let Some(d) = xdg_data {
                    data_candidates.push(d.join("senandung"));
                }
            }
            if Path::new("/mnt/hdd1").is_dir() {
                data_candidates.push(PathBuf::from("/mnt/hdd1/senandung/data"));
            }
            data_candidates.push(PathBuf::from("./data"));
            data_candidates.push(env::temp_dir().join("senandung"));
            data_candidates.push(PathBuf::from("/tmp/senandung"));
            resolve_first_writable_dir(&data_candidates)
        };

        // Music directory resolution
        let env_music_dir = get_env_value(&["SENANDUNG_MUSIC_DIR", "MUSIC_DIR"], os_env, &file_env)
            .map(PathBuf::from);
        let music_dir_explicit = cli_music_dir.is_some() || env_music_dir.is_some();

        let primary_music_dir = if let Some(explicit) = cli_music_dir.or(env_music_dir) {
            let _ = fs::create_dir_all(&explicit);
            explicit
        } else if Path::new("/mnt/hdd1/senandung").is_dir()
            && is_dir_usable(Path::new("/mnt/hdd1/senandung"))
        {
            PathBuf::from("/mnt/hdd1/senandung")
        } else if !is_root {
            if let Some(user_music) = home_dir
                .as_ref()
                .map(|h| h.join("Music"))
                .filter(|m| m.is_dir())
            {
                let candidate = user_music.join("senandung");
                let _ = fs::create_dir_all(&candidate);
                if is_dir_usable(&candidate) {
                    candidate
                } else {
                    resolved_data_dir.join("tracks")
                }
            } else {
                resolved_data_dir.join("tracks")
            }
        } else {
            resolved_data_dir.join("tracks")
        };

        let fallback_music_dir = cli_fallback_music_dir
            .or_else(|| {
                get_env_value(&["SENANDUNG_FALLBACK_MUSIC_DIR"], os_env, &file_env)
                    .map(PathBuf::from)
            })
            .unwrap_or_else(|| resolved_data_dir.join("tracks"));
        let _ = fs::create_dir_all(&fallback_music_dir);

        // Cache directory resolution
        let cache_dir = if let Some(explicit) = cli_cache_dir {
            let _ = fs::create_dir_all(&explicit);
            explicit
        } else if let Some(env_cache) =
            get_env_value(&["CACHE_DIR", "SENANDUNG_CACHE_DIR"], os_env, &file_env)
        {
            let p = PathBuf::from(env_cache);
            let _ = fs::create_dir_all(&p);
            p
        } else {
            let mut cache_candidates: Vec<PathBuf> = Vec::new();
            if !is_root {
                let xdg_cache = os_env
                    .get("XDG_CACHE_HOME")
                    .map(|s| s.trim())
                    .filter(|s| !s.is_empty())
                    .map(PathBuf::from)
                    .or_else(|| home_dir.as_ref().map(|h| h.join(".cache")));
                if let Some(c) = xdg_cache {
                    cache_candidates.push(c.join("senandung"));
                }
            }
            cache_candidates.push(PathBuf::from("/var/cache/senandung"));
            cache_candidates.push(resolved_data_dir.join("cache"));
            cache_candidates.push(env::temp_dir().join("senandung/cache"));
            cache_candidates.push(PathBuf::from("/tmp/senandung/cache"));
            resolve_first_writable_dir(&cache_candidates)
        };

        // Logging config
        let log_file = cli_log_file
            || get_env_value(&["SENANDUNG_LOG_FILE"], os_env, &file_env)
                .map(|v| v == "1" || v.eq_ignore_ascii_case("true"))
                .unwrap_or(false);

        let log_dir = if let Some(explicit) = cli_log_dir {
            explicit
        } else if let Some(env_log) = get_env_value(&["SENANDUNG_LOG_DIR"], os_env, &file_env) {
            PathBuf::from(env_log)
        } else {
            let log_candidates = [
                PathBuf::from("/var/log/senandung"),
                resolved_data_dir.join("logs"),
                env::temp_dir().join("senandung/logs"),
            ];
            resolve_first_writable_dir(&log_candidates)
        };

        let thumb_cache_mb = get_env_value(&["SENANDUNG_THUMB_CACHE_MB"], os_env, &file_env)
            .and_then(|v| v.parse::<u64>().ok())
            .unwrap_or(20)
            .clamp(1, 100);

        let admin_pin_seed = cli_admin_pin
            .filter(|s| !s.trim().is_empty())
            .or_else(|| get_env_value(&["SENANDUNG_ADMIN_PIN"], os_env, &file_env));
        let recovery_question_seed =
            get_env_value(&["SENANDUNG_RECOVERY_QUESTION"], os_env, &file_env);
        let recovery_answer_seed =
            get_env_value(&["SENANDUNG_RECOVERY_ANSWER"], os_env, &file_env);
        let yt_cookies_file = cli_cookies_file
            .or_else(|| {
                get_env_value(&["SENANDUNG_COOKIES_FILE", "YT_COOKIES_FILE"], os_env, &file_env)
                    .map(PathBuf::from)
            });

        let cfg = Self {
            host,
            port,
            data_dir: resolved_data_dir,
            primary_music_dir,
            fallback_music_dir,
            music_dir_explicit,
            cache_dir,
            log_file,
            log_dir,
            arch: detect_arch(),
            thumb_cache_mb,
            admin_pin_seed,
            recovery_question_seed,
            recovery_answer_seed,
            yt_cookies_file,
            env_file_used,
        };

        (action, cfg)
    }

    /// Resolves the active music storage path dynamically using a short-TTL cache
    /// to prevent SD-card wear and synchronous probe storms on hot API routes.
    pub fn resolve_music_storage(&self) -> StorageStatus {
        if is_dir_usable_cached(&self.primary_music_dir) {
            StorageStatus {
                active_path: self.primary_music_dir.clone(),
                is_fallback: false,
                primary_configured: self.primary_music_dir.clone(),
            }
        } else {
            let _ = fs::create_dir_all(&self.fallback_music_dir);
            StorageStatus {
                active_path: self.fallback_music_dir.clone(),
                is_fallback: true,
                primary_configured: self.primary_music_dir.clone(),
            }
        }
    }
}

pub fn print_version() {
    println!("senandung {} ({})", env!("CARGO_PKG_VERSION"), detect_arch());
}

pub fn print_help() {
    println!(
        "Senandung v{} - Self-Hosted Music Server & Multi-Device Audio Sync (Native Linux)\n\n\
        PENGGUNAAN:\n  \
          senandung [OPSI]\n\n\
        OPSI:\n  \
          --host <IP>                 Alamat IP bind server (default: 0.0.0.0)\n  \
          -p, --port <PORT>           Port HTTP & WebSocket (default: 8989)\n  \
          -d, --data-dir <DIR>        Direktori database state.db (default: /var/lib/senandung atau XDG)\n  \
          -m, --music-dir <DIR>       Direktori penyimpanan utama file musik\n  \
          --fallback-music-dir <DIR>  Direktori cadangan saat penyimpanan utama tidak terbaca\n  \
          --cache-dir <DIR>           Direktori disk cache thumbnail\n  \
          --cookies <FILE>            File cookies Netscape untuk yt-dlp (opsional)\n  \
          --env-file, --config <FILE> Path ke file konfigurasi .env\n  \
          --log-file                  Tulis log ke file dengan rotasi maks 2 MB\n  \
          --log-dir <DIR>             Direktori file log (default: /var/log/senandung atau data/logs)\n  \
          --admin-pin <PIN>           Seed Admin PIN awal (hanya berlaku jika belum diatur di DB)\n  \
          --reset-admin               Hapus Admin PIN & pertanyaan keamanan dari database lalu keluar\n  \
          --check, check, doctor      Periksa dependensi sistem (yt-dlp, ffmpeg, curl, JS runtime), direktori, & port\n  \
          -V, --version               Tampilkan versi Senandung\n  \
          -h, --help                  Tampilkan bantuan ini\n\n\
        ENVIRONMENT VARIABLES:\n  \
          HOST, PORT, DATA_DIR, SENANDUNG_MUSIC_DIR, SENANDUNG_FALLBACK_MUSIC_DIR,\n  \
          CACHE_DIR, SENANDUNG_COOKIES_FILE, SENANDUNG_BETTER_LYRICS_API_KEY,\n  \
          SENANDUNG_LOG_FILE, SENANDUNG_LOG_DIR, SENANDUNG_THUMB_CACHE_MB,\n  \
          SENANDUNG_ADMIN_PIN, SENANDUNG_RECOVERY_QUESTION, SENANDUNG_RECOVERY_ANSWER, RUST_LOG",
        env!("CARGO_PKG_VERSION")
    );
}

fn find_binary_on_path(bin: &str) -> Option<PathBuf> {
    if let Ok(path_var) = env::var("PATH") {
        for dir in env::split_paths(&path_var) {
            let candidate = dir.join(bin);
            if candidate.is_file() {
                return Some(candidate);
            }
        }
    }
    None
}

/// Detects an available JS runtime for yt-dlp's YouTube challenge solver (EJS).
pub fn find_js_runtime() -> Option<(&'static str, PathBuf)> {
    let candidates = [
        ("deno", "deno"),
        ("node", "node"),
        ("quickjs", "qjs"),
        ("quickjs", "quickjs"),
        ("bun", "bun"),
    ];
    for (runtime_id, bin) in candidates {
        if let Some(path) = find_binary_on_path(bin) {
            return Some((runtime_id, path));
        }
    }
    if let Ok(home) = env::var("HOME") {
        let deno_home = PathBuf::from(&home).join(".deno/bin/deno");
        if deno_home.is_file() {
            return Some(("deno", deno_home));
        }
        let bun_home = PathBuf::from(&home).join(".bun/bin/bun");
        if bun_home.is_file() {
            return Some(("bun", bun_home));
        }
    }
    None
}

pub fn run_environment_check(config: &AppConfig) -> i32 {
    println!("Senandung v{} Environment Check", env!("CARGO_PKG_VERSION"));
    println!("----------------------------------------------");
    println!("Arsitektur          : {}", config.arch);
    println!(
        "Config .env         : {}",
        config
            .env_file_used
            .as_ref()
            .map(|p| p.display().to_string())
            .unwrap_or_else(|| "(tidak ada, menggunakan env/default)".to_string())
    );
    println!("Bind Address        : {}:{}", config.host, config.port);

    let data_ok = is_dir_usable(&config.data_dir);
    let primary_ok = is_dir_usable(&config.primary_music_dir);
    let fallback_ok = is_dir_usable(&config.fallback_music_dir);
    let cache_ok = is_dir_usable(&config.cache_dir);

    println!(
        "Data Dir            : {} [{}]",
        config.data_dir.display(),
        if data_ok { "OK" } else { "ERROR: tidak bisa ditulis" }
    );
    println!(
        "Music Dir (Utama)   : {} [{} | {}]",
        config.primary_music_dir.display(),
        if config.music_dir_explicit { "eksplisit" } else { "auto" },
        if primary_ok {
            "OK"
        } else {
            "PERINGATAN: tidak terbaca/ditulis, memakai fallback"
        }
    );
    println!(
        "Music Dir (Fallback): {} [{}]",
        config.fallback_music_dir.display(),
        if fallback_ok { "OK" } else { "ERROR: tidak bisa ditulis" }
    );
    println!(
        "Cache Dir           : {} [{}]",
        config.cache_dir.display(),
        if cache_ok { "OK" } else { "ERROR: tidak bisa ditulis" }
    );

    println!("\nDependensi Eksternal:");
    for tool in ["yt-dlp", "ffmpeg", "curl", "nice", "ionice"] {
        match find_binary_on_path(tool) {
            Some(p) => println!("  [OK]   {:<8} -> {}", tool, p.display()),
            None => println!("  [MISS] {:<8} -> tidak ditemukan di PATH", tool),
        }
    }
    match find_js_runtime() {
        Some((rt, p)) => println!("  [OK]   js-rt    -> {} ({})", rt, p.display()),
        None => println!("  [WARN] js-rt    -> tidak ada deno/node/qjs/bun. Disarankan memasang deno agar yt-dlp dapat mengunduh semua format YouTube."),
    }
    match &config.yt_cookies_file {
        Some(path) if path.is_file() => {
            println!("  [OK]   cookies  -> {}", path.display())
        }
        Some(path) => {
            println!("  [WARN] cookies  -> file tidak ditemukan: {}", path.display())
        }
        None => {
            println!("  [INFO] cookies  -> tidak dikonfigurasi (opsional: SENANDUNG_COOKIES_FILE)")
        }
    }

    println!("\nPengecekan Port:");
    match config.host.parse::<IpAddr>() {
        Ok(ip) => {
            let addr = SocketAddr::new(ip, config.port);
            match TcpListener::bind(addr) {
                Ok(_) => println!("  [OK]   {} tersedia untuk bind.", addr),
                Err(e) => println!("  [INFO] {} tidak dapat di-bind langsung ({}).", addr, e),
            }
        }
        Err(e) => {
            println!("  [ERR]  Host '{}' tidak valid: {}", config.host, e);
            return 1;
        }
    }

    if data_ok && fallback_ok && cache_ok {
        println!("\nStatus keseluruhan: SIAP BERJALAN.");
        0
    } else {
        println!("\nStatus keseluruhan: PERLU PERBAIKAN IZIN DIREKTORI.");
        1
    }
}

pub fn detect_arch() -> String {
    match env::consts::ARCH {
        "aarch64" => "ARM64".to_string(),
        "arm" => "ARMv7".to_string(),
        "x86_64" => "X64".to_string(),
        other => other.to_uppercase(),
    }
}

pub fn resolve_first_writable_dir(candidates: &[PathBuf]) -> PathBuf {
    for candidate in candidates {
        if is_dir_usable(candidate) {
            return candidate.clone();
        }
    }
    let tmp = env::temp_dir().join("senandung");
    let _ = fs::create_dir_all(&tmp);
    tmp
}

pub fn is_dir_usable(dir: &Path) -> bool {
    if fs::create_dir_all(dir).is_err() {
        return false;
    }
    let probe_name = format!(
        ".senandung_probe_{}_{}",
        std::process::id(),
        current_epoch_ms()
    );
    let probe = dir.join(probe_name);
    match fs::write(&probe, b"ok") {
        Ok(_) => {
            let _ = fs::remove_file(&probe);
            true
        }
        Err(_) => false,
    }
}

pub fn is_dir_usable_cached(dir: &Path) -> bool {
    use std::sync::{Mutex, OnceLock};
    use std::time::{Duration, Instant};

    static PROBE_CACHE: OnceLock<Mutex<HashMap<PathBuf, (Instant, bool)>>> = OnceLock::new();
    let cache = PROBE_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    let ttl = Duration::from_secs(15);

    if let Ok(guard) = cache.lock() {
        if let Some((checked_at, ok)) = guard.get(dir) {
            if checked_at.elapsed() < ttl {
                return *ok;
            }
        }
    }

    let usable = is_dir_usable(dir);
    if let Ok(mut guard) = cache.lock() {
        guard.insert(dir.to_path_buf(), (Instant::now(), usable));
    }
    usable
}

/// Validates that `path` resides strictly inside the configured primary or fallback music directory
/// and is a supported audio file (prevents deleting arbitrary filesystem paths).
pub fn is_path_within_allowed_music_dirs(config: &AppConfig, path: &Path) -> bool {
    let Ok(canon_target) = fs::canonicalize(path) else {
        return false;
    };
    if !canon_target.is_file() || !is_supported_audio_ext(&canon_target) {
        return false;
    }

    let allowed_roots = [&config.primary_music_dir, &config.fallback_music_dir];
    for root in allowed_roots {
        if let Ok(canon_root) = fs::canonicalize(root) {
            if canon_target.starts_with(&canon_root) {
                return true;
            }
        }
    }
    false
}

/// Recursively scans configured primary and fallback music directories for audio files
/// and registers newly discovered files into Sled DB while preserving existing DB metadata.
pub fn scan_local_music_dirs(config: &AppConfig, db: &Database) -> Vec<Track> {
    let mut scan_roots = Vec::new();
    if config.primary_music_dir.exists() {
        scan_roots.push(config.primary_music_dir.clone());
    }
    if config.fallback_music_dir.exists() && !scan_roots.contains(&config.fallback_music_dir) {
        scan_roots.push(config.fallback_music_dir.clone());
    }

    let existing_tracks = db.list_all_tracks().unwrap_or_default();
    let mut known_paths: HashSet<PathBuf> =
        existing_tracks.iter().map(|t| t.file_path.clone()).collect();

    let mut discovered_files = Vec::new();
    for root in &scan_roots {
        collect_audio_files_recursive(root, 0, &mut discovered_files);
    }

    for file_path in discovered_files {
        if known_paths.contains(&file_path) {
            continue;
        }
        if let Some(track) = build_track_from_file(&file_path) {
            let _ = db.save_track(&track);
            known_paths.insert(file_path);
        }
    }

    db.list_all_tracks().unwrap_or_default()
}

fn collect_audio_files_recursive(dir: &Path, depth: usize, out: &mut Vec<PathBuf>) {
    if depth > 4 {
        return;
    }
    let Ok(entries) = fs::read_dir(dir) else {
        return;
    };

    for entry in entries.flatten() {
        let path = entry.path();
        let Some(name) = path.file_name().and_then(|n| n.to_str()) else {
            continue;
        };
        if name.starts_with('.') || name == "state.db" || name == "cache" || name == "data" || name == "logs" {
            continue;
        }

        if path.is_dir() {
            collect_audio_files_recursive(&path, depth + 1, out);
        } else if is_supported_audio_ext(&path) {
            out.push(path);
        }
    }
}

pub fn is_supported_audio_ext(path: &Path) -> bool {
    let Some(ext) = path.extension().and_then(|e| e.to_str()) else {
        return false;
    };
    matches!(
        ext.to_ascii_lowercase().as_str(),
        "mp3" | "flac" | "m4a" | "opus" | "ogg" | "wav"
    )
}

pub fn audio_mime_for_path(path: &Path) -> &'static str {
    match path
        .extension()
        .and_then(|e| e.to_str())
        .map(|s| s.to_ascii_lowercase())
        .as_deref()
    {
        Some("flac") => "audio/flac",
        Some("m4a") => "audio/mp4",
        Some("opus") => "audio/ogg; codecs=opus",
        Some("ogg") => "audio/ogg",
        Some("wav") => "audio/wav",
        _ => "audio/mpeg",
    }
}

fn build_track_from_file(path: &Path) -> Option<Track> {
    let meta = fs::metadata(path).ok()?;
    if meta.len() == 0 {
        return None;
    }

    let stem = path.file_stem()?.to_string_lossy().to_string();
    let mut raw_title = stem.clone();
    let mut youtube_id = String::new();

    if let Some(open_idx) = raw_title.rfind(" [") {
        if raw_title.ends_with(']') {
            let candidate = &raw_title[open_idx + 2..raw_title.len() - 1];
            if candidate.len() == 11
                && candidate
                    .chars()
                    .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
            {
                youtube_id = candidate.to_string();
                raw_title = raw_title[..open_idx].trim().to_string();
            }
        }
    }

    if youtube_id.is_empty()
        && stem.len() == 11
        && stem
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
    {
        youtube_id = stem.clone();
    }

    let (artist, title) = if let Some((a, t)) = raw_title.split_once(" - ") {
        (a.trim().to_string(), t.trim().to_string())
    } else {
        ("Koleksi Lokal".to_string(), raw_title)
    };

    let mtime_ms = meta
        .modified()
        .ok()
        .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as u64)
        .unwrap_or_else(current_epoch_ms);

    let track_id = if !youtube_id.is_empty() {
        youtube_id.clone()
    } else {
        let mut h: u64 = 0xcbf29ce484222325;
        for &b in path.to_string_lossy().as_bytes() {
            h ^= b as u64;
            h = h.wrapping_mul(0x100000001b3);
        }
        format!("local_{:016x}", h)
    };

    let thumbnail_url = if !youtube_id.is_empty() {
        format!("/api/v1/thumbnail/{}", youtube_id)
    } else {
        String::new()
    };

    let estimated_duration = (meta.len() / 16_000).max(1);

    Some(Track {
        id: track_id.clone(),
        youtube_id: if youtube_id.is_empty() {
            track_id
        } else {
            youtube_id
        },
        title,
        artist,
        duration_sec: estimated_duration,
        thumbnail_url,
        file_path: path.to_path_buf(),
        added_by: "Penyimpanan Lokal".to_string(),
        added_at_ms: mtime_ms,
    })
}

/// Periodic Storage Health Check & Auto-Migration.
/// Skips startup tick; every 5 minutes checks if primary storage reconnected and migrates fallback files
/// while preserving existing DB track metadata (title/artist/duration/added_by).
pub fn start_storage_health_checker(config: AppConfig, db: std::sync::Arc<Database>) {
    if config.primary_music_dir == config.fallback_music_dir {
        return;
    }

    tokio::spawn(async move {
        let mut interval = tokio::time::interval(std::time::Duration::from_secs(300));
        interval.tick().await; // Skip immediate startup tick

        loop {
            interval.tick().await;
            let cfg = config.clone();
            let db_ref = db.clone();
            let _ = tokio::task::spawn_blocking(move || {
                migrate_fallback_tracks_to_primary(&cfg, &db_ref);
            })
            .await;
        }
    });
}

fn migrate_fallback_tracks_to_primary(config: &AppConfig, db: &Database) {
    if config.primary_music_dir == config.fallback_music_dir {
        return;
    }
    if !is_dir_usable(&config.primary_music_dir) || !config.fallback_music_dir.exists() {
        return;
    }

    let existing_tracks = db.list_all_tracks().unwrap_or_default();
    let Ok(entries) = fs::read_dir(&config.fallback_music_dir) else {
        return;
    };

    for entry in entries.flatten() {
        let path = entry.path();
        if !path.is_file() || !is_supported_audio_ext(&path) {
            continue;
        }
        let Some(filename) = path.file_name() else {
            continue;
        };
        let target_path = config.primary_music_dir.join(filename);

        let matched_existing = existing_tracks
            .iter()
            .find(|t| t.file_path == path)
            .cloned()
            .or_else(|| {
                build_track_from_file(&path)
                    .and_then(|tmp| db.get_track(&tmp.id).ok().flatten())
            });

        let moved = fs::rename(&path, &target_path).is_ok()
            || fs::copy(&path, &target_path)
                .map(|_| {
                    let _ = fs::remove_file(&path);
                })
                .is_ok();

        if moved {
            if let Some(mut existing) = matched_existing {
                existing.file_path = target_path;
                let _ = db.save_track(&existing);
            } else if let Some(track) = build_track_from_file(&target_path) {
                let _ = db.save_track(&track);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_parse_env_file_and_precedence() {
        let tmp = tempfile::tempdir().unwrap();
        let env_path = tmp.path().join("senandung.env");
        fs::write(
            &env_path,
            "# Comment line\n\
             PORT=\"9090\"\n\
             export HOST='127.0.0.1'\n\
             DATA_DIR=/tmp/from_env_file\n\
             SENANDUNG_MUSIC_DIR=/tmp/music_from_file # inline comment\n\
             SENANDUNG_ADMIN_PIN=1234\n",
        )
        .unwrap();

        let parsed = parse_env_file(&env_path);
        assert_eq!(parsed.get("PORT").map(String::as_str), Some("9090"));
        assert_eq!(parsed.get("HOST").map(String::as_str), Some("127.0.0.1"));
        assert_eq!(
            parsed.get("SENANDUNG_MUSIC_DIR").map(String::as_str),
            Some("/tmp/music_from_file")
        );

        let data_dir = tmp.path().join("data_cli");
        let music_env = tmp.path().join("music_os");
        let mut os_env = HashMap::new();
        os_env.insert("PORT".to_string(), "7777".to_string());
        os_env.insert(
            "SENANDUNG_MUSIC_DIR".to_string(),
            music_env.to_string_lossy().to_string(),
        );

        let args = vec![
            "senandung".to_string(),
            "--env-file".to_string(),
            env_path.to_string_lossy().to_string(),
            "--port".to_string(),
            "8888".to_string(),
            "--data-dir".to_string(),
            data_dir.to_string_lossy().to_string(),
            "--check".to_string(),
        ];

        let (action, cfg) = AppConfig::parse_cli_and_config_from(&args, &os_env, false);
        assert_eq!(action, CliAction::CheckEnvironment);
        assert_eq!(cfg.port, 8888); // CLI beats OS env (7777) and .env file (9090)
        assert_eq!(cfg.host, "127.0.0.1"); // From .env file
        assert_eq!(cfg.primary_music_dir, music_env); // OS env beats .env file
        assert!(cfg.music_dir_explicit);
        assert_eq!(cfg.admin_pin_seed.as_deref(), Some("1234"));
    }

    #[test]
    fn test_migrate_preserves_existing_metadata() {
        let tmp = tempfile::tempdir().unwrap();
        let primary = tmp.path().join("primary");
        let fallback = tmp.path().join("fallback");
        let data = tmp.path().join("data");
        fs::create_dir_all(&primary).unwrap();
        fs::create_dir_all(&fallback).unwrap();
        fs::create_dir_all(&data).unwrap();

        let fallback_file = fallback.join("My Song [dQw4w9WgXcQ].mp3");
        fs::write(&fallback_file, vec![1u8; 32_000]).unwrap();

        let db = Database::open(&data).unwrap();
        let original = Track {
            id: "dQw4w9WgXcQ".to_string(),
            youtube_id: "dQw4w9WgXcQ".to_string(),
            title: "Original YouTube Title".to_string(),
            artist: "Original Artist".to_string(),
            duration_sec: 212,
            thumbnail_url: "/api/v1/thumbnail/dQw4w9WgXcQ".to_string(),
            file_path: fallback_file.clone(),
            added_by: "Listener".to_string(),
            added_at_ms: 555_555,
        };
        db.save_track(&original).unwrap();

        let cfg = AppConfig {
            host: "127.0.0.1".to_string(),
            port: 8989,
            data_dir: data,
            primary_music_dir: primary.clone(),
            fallback_music_dir: fallback,
            music_dir_explicit: true,
            cache_dir: tmp.path().join("cache"),
            log_file: false,
            log_dir: tmp.path().join("logs"),
            arch: "X64".to_string(),
            thumb_cache_mb: 20,
            admin_pin_seed: None,
            recovery_question_seed: None,
            recovery_answer_seed: None,
            yt_cookies_file: None,
            env_file_used: None,
        };

        migrate_fallback_tracks_to_primary(&cfg, &db);
        let migrated = db.get_track("dQw4w9WgXcQ").unwrap().unwrap();
        assert_eq!(migrated.file_path, primary.join("My Song [dQw4w9WgXcQ].mp3"));
        assert_eq!(migrated.title, "Original YouTube Title");
        assert_eq!(migrated.artist, "Original Artist");
        assert_eq!(migrated.duration_sec, 212);
    }
}
