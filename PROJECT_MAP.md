# PROJECT MAP - SENANDUNG v3.5.3 (Synced Lyrics 60fps, Split Focus Drawer & Concert Poster Edition)

> **PANDUAN NAVIGASI FILE - GUNAKAN FILE INI UNTUK MENEMUKAN MODUL KUNCI**

## Struktur Direktori

```text
Senandung/
├── .antigravity/
│   └── rules.md              # Protokol eksekusi, quality standards & aturan wajib rilis/uninstall
├── .github/
│   ├── RELEASE_RULES.md      # Aturan rilis, sinkronisasi versi, CHANGELOG & uninstaller per versi
│   └── workflows/build.yml   # CI/CD test & build multi-arch Linux + aset uninstall per versi
├── src/
│   ├── main.rs               # Entry point, CLI action dispatch, Axum server & graceful shutdown
│   ├── lib.rs                # Library exports untuk integration tests
│   ├── server/
│   │   ├── mod.rs            # Shared build_router (stream route dipisah dari CompressionLayer + auth/me/lyrics)
│   │   ├── api.rs            # REST API (Auth, Me Sync, Admin PIN, Room CRUD, Playlists, Lyrics, Stream 64KB Range)
│   │   ├── lyrics.rs         # Proxy lirik 9 sumber (prioritas sinkron asli, pembersih tag LRC, koreksi offset, matching durasi)
│   │   ├── ws.rs             # WebSocket handler (Solo isolation, Room sync, server_now_ms, device dedup)
│   │   ├── downloader.rs     # YouTube search (Innertube) & yt-dlp worker (4 opsi x 3 percobaan, JS runtime, cookies)
│   │   └── static_cache.rs   # Handler file statis UI dari RAM via rust-embed + ETag
│   ├── core/
│   │   ├── mod.rs            # Core exports
│   │   ├── admin.rs          # Admin PIN SHA-256 salted, 5 security questions, rate limiter & seeding
│   │   ├── auth.rs           # Akun pengguna (Username + PIN 6 digit), sesi token & AuthSettings
│   │   ├── state.rs          # AppState (auth_limiter), RoomState (server_now_ms), Room CRUD & global removal
│   │   ├── db.rs             # Sled DB (tracks/rooms/playlists/admin + accounts/sessions/user_playlists/user_history/auth_settings)
│   │   ├── sync.rs           # Jitter buffer 350ms, RTT-aware SNTP helper & median filter
│   │   ├── audio_engine.rs   # [DORMANT] Symphonia/CPAL module (feature-gated local-audio)
│   │   └── cache.rs          # Non-blocking LRU disk cache untuk thumbnail/artwork
│   ├── logging/
│   │   └── mod.rs            # Tracing setup + 2MB rotation + ENOSPC stderr fallback
│   └── utils/
│       └── system.rs         # Hybrid Linux/XDG config, parser .env, --cookies, JS runtime, CLI --check/--reset-admin
├── tests/
│   ├── streaming_test.rs     # Range 206/416, Cache-Control & zero-compression audio stream tests
│   └── admin_and_api_test.rs # Admin PIN, Akun/Guest/Legacy Import/Reg Lock, CRUD, WS & Lyrics tests
├── web/                      # Frontend PWA Onyx Concert Poster UI (Vanilla HTML/CSS/JS, NO framework)
│   ├── index.html            # Onyx 5-Tab UI, Split Focus Drawer, Category Banner, Tour Arrow, Modals 9-11
│   ├── app.js                # 60fps Lyrics rAF, Per-Track Paskan, Focus Drawer/Swipe, Smart Band Grouping & 7-Step Tour
│   ├── sw.js                 # Legacy Service Worker cleanup (unregister & purge cache on upgrade)
│   └── style.css             # Concert Poster Dark/Light tokens, 2-tone ambient, 4:3 crop, split mobile drawer & tour arrow
├── scripts/
│   ├── install.sh            # Native Linux installer (system systemd, --user & senandung-uninstall)
│   └── uninstall.sh          # Native Linux uninstaller (--user, --purge, --version)
├── Cargo.toml                # Rust dependencies (v3.5.3)
├── CHANGELOG.md              # Riwayat perubahan per versi (Keep a Changelog)
├── PROJECT_MAP.md            # This file
├── RELEASE_NOTES.md          # Version release notes
└── README.md                 # Documentation
```

## File Kunci per Fitur

### Native Linux Runtime, Installer & Uninstaller
- `src/utils/system.rs` - Parser `.env`, prioritas CLI > Env > `.env` > XDG/Linux defaults, `--cookies`, deteksi JS runtime, `--check`, scanner lokal, cache TTL probe penyimpanan
- `scripts/install.sh` & `scripts/uninstall.sh` - Installer & uninstaller systemd system + `--user` mode (memasang dan menghapus `senandung-uninstall`, mendukung `--version`)

### Akun, Guest Lokal & Keamanan Admin
- `src/core/auth.rs` - Username + PIN 6 digit (salted SHA-256), sesi acak, dan `AuthSettings` (`registration_open`, `legacy_playlists_imported`)
- `src/core/admin.rs` - Salted SHA-256 Admin PIN, 5 pertanyaan keamanan, rate limiter 5x/60s, seeding `SENANDUNG_ADMIN_PIN`
- `src/server/api.rs` - Endpoint `/api/v1/auth/*`, `/api/v1/me/playlists*`, `/api/v1/me/history`, `/api/v1/admin/registration`, serta proteksi `X-Admin-Pin`

### Lirik Sinkron & Unduhan Tahan Gagal
- `src/server/lyrics.rs` - Resolusi 9 sumber lirik tanpa crate eksternal (via async `curl`), parser LRC/Enhanced LRC/TTML, romanisasi & terjemahan Google Translate `gtx` + cache Sled
- `src/server/downloader.rs` - Tangga fallback 4 opsi x 3 percobaan per opsi, progres langsung `"Opsi X/4 (...) · Percobaan Y/3"`, pembersihan file parsial, ekstraksi audio fallback FFmpeg

### Live Room Sync, Streaming & Batch Playlist
- `src/core/sync.rs` & `src/server/ws.rs` - Jitter buffer 350ms, SNTP RTT terendah, `server_now_ms`, deduplikasi perangkat, pemulihan `Lagged`, Room persisten saat layar mati
- `src/server/mod.rs` & `src/server/api.rs` - `/api/v1/stream/:track_id` 64 KB tanpa gzip/brotli + `Cache-Control: private, max-age=3600`
- `web/app.js` & `web/index.html` - 3 alur tambah playlist massal Mode Solo (`+ Playlist` picker, `Pilih Banyak` di Beranda, `+ Tambah Banyak` di tab Playlist)
