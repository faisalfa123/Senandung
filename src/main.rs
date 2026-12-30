mod core;
mod logging;
mod server;
mod utils;

use std::collections::{HashMap, HashSet};
use std::net::{IpAddr, Ipv4Addr, SocketAddr};
use std::sync::Arc;

use anyhow::Result;
use tokio::sync::{broadcast, Mutex, RwLock};

use crate::core::{
    admin::{seed_admin_from_config, AdminRateLimiter},
    cache::ThumbnailCache,
    db::Database,
    state::{AppState, RoomBroadcastEvent},
};
use crate::logging::{init_logging, safe_log_error};
use crate::server::{
    build_router,
    downloader::{run_download_worker, spawn_download_worker},
};
use crate::utils::system::{
    print_help, print_version, run_environment_check, AppConfig, CliAction,
};

#[tokio::main(flavor = "multi_thread", worker_threads = 2)]
async fn main() -> Result<()> {
    let (cli_action, config) = AppConfig::parse_cli_and_config();

    match cli_action {
        CliAction::ShowHelp => {
            print_help();
            return Ok(());
        }
        CliAction::ShowVersion => {
            print_version();
            return Ok(());
        }
        CliAction::CheckEnvironment => {
            let code = run_environment_check(&config);
            std::process::exit(code);
        }
        CliAction::ResetAdmin => {
            let db = Database::open(&config.data_dir)?;
            db.clear_admin_config()?;
            db.flush_async().await?;
            println!(
                "Admin PIN dan pertanyaan keamanan telah dihapus dari {}.",
                db.db_path.display()
            );
            println!("Silakan buka antarmuka web Senandung untuk mengatur Admin PIN baru.");
            return Ok(());
        }
        CliAction::Run => {}
    }

    init_logging(config.log_file, &config.log_dir);

    let db = Arc::new(Database::open(&config.data_dir)?);
    seed_admin_from_config(&db, &config);

    let thumbnail_cache = Arc::new(Mutex::new(ThumbnailCache::new(
        &config.cache_dir,
        config.thumb_cache_mb,
    )));

    let (download_tx, download_rx) = spawn_download_worker();
    let (global_tx, _) = broadcast::channel(32);

    let app_state = AppState {
        config: config.clone(),
        db: db.clone(),
        rooms: Arc::new(RwLock::new(HashMap::new())),
        downloads: Arc::new(RwLock::new(HashMap::new())),
        in_flight_downloads: Arc::new(Mutex::new(HashSet::new())),
        download_tx,
        global_tx: global_tx.clone(),
        thumbnail_cache,
        admin_limiter: Arc::new(Mutex::new(AdminRateLimiter::new())),
        auth_limiter: Arc::new(Mutex::new(AdminRateLimiter::new())),
        playlist_lock: Arc::new(Mutex::new(())),
        pending_download_rooms: Arc::new(Mutex::new(HashMap::new())),
    };

    // Auto-scan local music directories on blocking thread pool at startup
    let scan_cfg = config.clone();
    let scan_db = db.clone();
    let discovered_tracks = tokio::task::spawn_blocking(move || {
        crate::utils::system::scan_local_music_dirs(&scan_cfg, &scan_db)
    })
    .await
    .unwrap_or_default();

    // Pre-initialize Lobby and all persisted rooms (seed Lobby if empty and tracks exist)
    app_state.load_persisted_rooms().await;
    let lobby_handle = app_state.ensure_default_lobby().await;
    {
        let mut lobby_state = lobby_handle.state.write().await;
        if lobby_state.playlist.is_empty() && !discovered_tracks.is_empty() {
            for t in discovered_tracks.into_iter().take(50) {
                lobby_state.playlist.push(t);
            }
            let _ = db.save_room_state(&lobby_state);
        }
    }

    // Spawn background download worker pool
    let worker_state = app_state.clone();
    tokio::spawn(async move {
        run_download_worker(download_rx, worker_state).await;
    });

    // Spawn periodic storage health check and auto-migrate task
    crate::utils::system::start_storage_health_checker(config.clone(), db.clone());

    // Spawn lightweight background lyrics backfill worker (max 2 attempts per track)
    crate::server::lyrics::spawn_lyrics_backfill_worker(app_state.clone());

    let app = build_router(app_state.clone());

    let ip: IpAddr = config
        .host
        .parse()
        .unwrap_or(IpAddr::V4(Ipv4Addr::UNSPECIFIED));
    let addr = SocketAddr::new(ip, config.port);
    let listener = tokio::net::TcpListener::bind(addr).await?;
    tracing::info!(
        "Senandung v{} listening on http://{}",
        env!("CARGO_PKG_VERSION"),
        addr
    );

    let shutdown_state = app_state.clone();
    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal(shutdown_state))
        .await?;

    let _ = db.flush_async().await;
    Ok(())
}

async fn shutdown_signal(state: AppState) {
    let ctrl_c = async {
        let _ = tokio::signal::ctrl_c().await;
    };

    #[cfg(unix)]
    let terminate = async {
        if let Ok(mut sigterm) =
            tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
        {
            sigterm.recv().await;
        }
    };

    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => {},
        _ = terminate => {},
    }

    let _ = state.global_tx.send(RoomBroadcastEvent::ServerShutdown {
        message: "server shutting down".to_string(),
    });

    let rooms = state.rooms.read().await;
    for handle in rooms.values() {
        let r_state = handle.state.read().await;
        if let Err(e) = state.db.save_room_state(&r_state) {
            safe_log_error("Failed to save room state during shutdown", &e);
        }
    }
    if let Err(e) = state.db.flush_async().await {
        safe_log_error("Failed to flush sled DB during shutdown", &e);
    }
}
