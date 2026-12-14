# PROJECT MAP - SENANDUNG v3.4.0 (Onyx UI & Native Linux Edition)

> **PANDUAN NAVIGASI FILE - GUNAKAN FILE INI UNTUK MENEMUKAN MODUL KUNCI**

## Struktur Direktori

```text
Senandung/
├── .antigravity/
│   └── rules.md              # Protokol eksekusi & quality standards
├── .github/
│   ├── RELEASE_RULES.md      # Aturan rilis dan sinkronisasi versi
│   └── workflows/build.yml   # CI/CD test & build multi-arch Linux releases
├── src/
│   ├── main.rs               # Entry point, CLI action dispatch, Axum server & graceful shutdown
│   ├── lib.rs                # Library exports untuk integration tests
│   ├── server/
│   │   ├── mod.rs            # Shared build_router (stream route dipisah dari CompressionLayer)
│   │   ├── api.rs            # REST API (Admin PIN, Room CRUD, Track delete, Playlists, Stream 8KB Range)
│   │   ├── ws.rs             # WebSocket handler (Solo isolation, Room sync, add_track, prev_track)
│   │   ├── downloader.rs     # YouTube search (Innertube) & yt-dlp worker (nice/ionice, in-flight dedup)
│   │   └── static_cache.rs   # Handler file statis UI dari RAM via rust-embed + ETag
│   ├── core/
│   │   ├── mod.rs            # Core exports
│   │   ├── admin.rs          # Admin PIN SHA-256 salted, 5 security questions, rate limiter & seeding
│   │   ├── state.rs          # AppState, RoomState, PlaylistDelta, Room CRUD & global track removal
│   │   ├── db.rs             # Sled DB integration (rooms_v3, tracks_v3, custom_playlists_v3, admin_v3)
│   │   ├── sync.rs           # Multi-sample median NTP offset & jitter scheduling
│   │   ├── audio_engine.rs   # [DORMANT] Symphonia/CPAL module (feature-gated local-audio)
│   │   └── cache.rs          # Non-blocking LRU disk cache untuk thumbnail/artwork
│   ├── logging/
│   │   └── mod.rs            # Tracing setup + 2MB rotation + ENOSPC stderr fallback
│   └── utils/
│       └── system.rs         # Hybrid Linux/XDG config, parser .env, CLI --check/--reset-admin, storage scanner
├── tests/
│   ├── streaming_test.rs     # Range 206/416 & zero-compression audio stream tests
│   └── admin_and_api_test.rs # Admin PIN, recovery reset, Room/Track/Playlist CRUD & WS isolation tests
├── web/                      # Frontend PWA Onyx UI (Vanilla HTML/CSS/JS, NO framework)
│   ├── index.html            # Onyx 5-Tab UI (Beranda/Eksplorasi/Playlist/Room/Pengaturan) & Modals/Sheet
│   ├── app.js                # Audio engine, Tema Dark/Light, Mode Layar, Solo/Room sync, Track Action Sheet
│   ├── sw.js                 # Legacy Service Worker cleanup (unregister & purge cache on upgrade)
│   └── style.css             # Onyx Dark/Light WCAG AA tokens, 3-state responsive CSS & reduced-motion
├── scripts/
│   ├── install.sh            # Native Linux installer (system systemd & --user non-root mode)
│   └── uninstall.sh          # Native Linux uninstaller (--user & --purge)
├── Cargo.toml                # Rust dependencies (v3.4.0)
├── PROJECT_MAP.md            # This file
├── RELEASE_NOTES.md          # Version release changelog
└── README.md                 # Documentation
```

## File Kunci per Fitur

### Native Linux Runtime & Konfigurasi
- `src/utils/system.rs` - Parser `.env`, prioritas CLI > Env > `.env` > XDG/Linux defaults, `--check`, scanner lokal, migrasi metadata-safe
- `scripts/install.sh` & `scripts/uninstall.sh` - Installer & uninstaller systemd system + `--user` mode (limit RAM aman untuk `yt-dlp`/`ffmpeg`)

### Admin PIN, Pemulihan & Keamanan
- `src/core/admin.rs` - Salted SHA-256, 5 pertanyaan keamanan, rate limiter 5x/60s, seeding `SENANDUNG_ADMIN_PIN`
- `src/server/api.rs` - Endpoint `/api/v1/admin/*`, proteksi `X-Admin-Pin` pada Room create/delete, Track delete permanen, Playlist delete

### Live Room Sync & Streaming
- `src/server/ws.rs` - Isolasi Solo vs Room (`join_room`/`leave_room`), `add_track`, `prev_track`, index shift fix
- `src/server/mod.rs` & `src/server/api.rs` - `/api/v1/stream/:track_id` tanpa gzip/brotli, suffix range & `416 Range Not Satisfiable`
