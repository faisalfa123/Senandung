pub mod api;
pub mod downloader;
pub mod lyrics;
pub mod static_cache;
pub mod ws;

use axum::{
    body::Body,
    http::Request,
    middleware::{self, Next},
    response::Response,
    routing::{delete, get, post},
    Router,
};
use tower_http::{
    compression::CompressionLayer,
    cors::{Any, CorsLayer},
};

use crate::core::state::AppState;

async fn debug_request_logger(req: Request<Body>, next: Next) -> Response {
    let method = req.method().clone();
    let uri = req.uri().clone();
    let resp = next.run(req).await;
    tracing::debug!("{} {} -> {}", method, uri, resp.status().as_u16());
    resp
}

/// Builds the production Axum router.
/// Audio streaming (`/api/v1/stream/:track_id`) is deliberately excluded from `CompressionLayer`
/// so HTTP Range headers, Content-Length, and SBC CPU usage remain exact and lightweight.
pub fn build_router(state: AppState) -> Router {
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    let stream_routes = Router::new()
        .route("/api/v1/stream/:track_id", get(api::stream_track_handler));

    let compressed_routes = Router::new()
        .route("/", get(static_cache::serve_index_handler))
        .route("/api/v1/health", get(api::health_handler))
        .route("/api/v1/search", get(api::search_handler))
        .route("/api/v1/download", post(api::enqueue_download_handler))
        .route("/api/v1/downloads", get(api::list_downloads_handler))
        .route("/api/v1/download/status/:id", get(api::download_status_handler))
        .route("/api/v1/tracks", get(api::list_tracks_handler))
        .route("/api/v1/tracks/:id", delete(api::delete_track_handler))
        .route(
            "/api/v1/playlists",
            get(api::list_playlists_handler).post(api::create_playlist_handler),
        )
        .route(
            "/api/v1/playlists/:name/tracks",
            post(api::add_playlist_track_handler),
        )
        .route(
            "/api/v1/playlists/:name/tracks/:track_id",
            delete(api::remove_playlist_track_handler),
        )
        .route("/api/v1/playlists/:name", delete(api::delete_playlist_handler))
        .route("/api/v1/migrate-playlists", post(api::migrate_playlists_handler))
        .route(
            "/api/v1/rooms",
            get(api::list_rooms_handler).post(api::create_room_handler),
        )
        .route("/api/v1/rooms/:id", delete(api::delete_room_handler))
        .route("/api/v1/admin/status", get(api::admin_status_handler))
        .route("/api/v1/admin/setup", post(api::admin_setup_handler))
        .route("/api/v1/admin/verify", post(api::admin_verify_handler))
        .route(
            "/api/v1/admin/recovery-setup",
            post(api::admin_recovery_setup_handler),
        )
        .route("/api/v1/admin/change-pin", post(api::admin_change_pin_handler))
        .route("/api/v1/admin/reset-pin", post(api::admin_reset_pin_handler))
        .route("/api/v1/admin/registration", post(api::admin_set_registration_handler))
        .route("/api/v1/auth/status", get(api::auth_status_handler))
        .route("/api/v1/auth/register", post(api::auth_register_handler))
        .route("/api/v1/auth/login", post(api::auth_login_handler))
        .route("/api/v1/auth/logout", post(api::auth_logout_handler))
        .route("/api/v1/auth/me", get(api::auth_me_handler))
        .route(
            "/api/v1/me/playlists",
            get(api::me_list_playlists_handler).post(api::me_create_playlist_handler),
        )
        .route(
            "/api/v1/me/playlists/:name/tracks",
            post(api::me_add_playlist_track_handler),
        )
        .route(
            "/api/v1/me/playlists/:name/tracks/batch",
            post(api::me_add_playlist_tracks_batch_handler),
        )
        .route(
            "/api/v1/me/playlists/:name/tracks/:track_id",
            delete(api::me_remove_playlist_track_handler),
        )
        .route(
            "/api/v1/me/playlists/:name",
            delete(api::me_delete_playlist_handler),
        )
        .route(
            "/api/v1/me/history",
            get(api::me_get_history_handler)
                .post(api::me_push_history_handler)
                .delete(api::me_clear_history_handler),
        )
        .route("/api/v1/thumbnail/:id", get(api::thumbnail_handler))
        .route("/api/v1/artwork/:id", get(api::thumbnail_handler))
        .route("/api/v1/lyrics", get(api::get_lyrics_handler))
        .route("/api/v1/lyrics/status", get(api::lyrics_library_status_handler))
        .route("/api/v1/lyrics/backfill", post(api::trigger_lyrics_backfill_handler))
        .route("/api/v1/lyrics/translate", post(api::translate_lyrics_handler))
        .route("/ws", get(ws::ws_handler))
        .route("/*path", get(static_cache::serve_static_asset_handler))
        .layer(CompressionLayer::new());

    Router::new()
        .merge(stream_routes)
        .merge(compressed_routes)
        .layer(cors)
        .layer(middleware::from_fn(debug_request_logger))
        .with_state(state)
}
