# 🤖 ANTIGRAVITY EXECUTION RULES

## 🎯 Core Principles
1. **Token Efficiency (Strict Targeting)**: Gunakan tabel **Meta-Map** di bawah untuk langsung menuju direktori/file target. **DILARANG** scan seluruh repo (`find`, `grep -r`, atau membaca file di luar target) kecuali simbol yang dicari tidak ada di file target.
2. **Direct Execution**: Tulis kode langsung, jangan tanya "file mana yang harus diedit?"
3. **Hardware-Aware**: Target STB HG680P/Odroid C2: ringan, stabil, zero-latency
4. **Language**: Penjelasan = Bahasa Indonesia, Kode = Bahasa Inggris

## 🗺️ Meta-Map: Fungsionalitas -> Target Direktori & File

| Fungsionalitas / Area | Target Direktori & File Kunci |
|---|---|
| **Entry Point & Router** | `src/main.rs`, `src/server/mod.rs` |
| **REST API & Stream** | `src/server/api.rs` |
| **Multi-Source Lyrics & Translate** | `src/server/lyrics.rs` |
| **Live Room, WS & NTP Sync** | `src/server/ws.rs`, `src/core/state.rs`, `src/core/sync.rs` |
| **Admin PIN & Recovery** | `src/core/admin.rs` |
| **Account, Session & Guest Sync** | `src/core/auth.rs` |
| **YouTube Downloader (4x3 Fallback)** | `src/server/downloader.rs` |
| **Static & Disk Cache** | `src/server/static_cache.rs`, `src/core/cache.rs` |
| **Database (Sled)** | `src/core/db.rs` |
| **Audio Engine (Dormant)** | `src/core/audio_engine.rs` |
| **Logging & Rotation** | `src/logging/mod.rs` |
| **System, CLI & Storage** | `src/utils/system.rs` |
| **Frontend UI & PWA** | `web/index.html`, `web/app.js`, `web/style.css`, `web/sw.js` |
| **Tests** | `tests/` |
| **Scripts, Changelog & Config** | `scripts/install.sh`, `scripts/uninstall.sh`, `CHANGELOG.md`, `Cargo.toml` |

> **Aturan Update Map**: Jika menambah/memindahkan file atau fitur baru, perbarui tabel di atas di akhir sesi.

## 📋 Execution Protocol
- Kerjakan **SATU FASE** per sesi
- Tunggu konfirmasi user sebelum lanjut fase berikutnya
- Validasi setiap fase sebelum selesai

## 🚫 Absolute Don'ts
- JANGAN gunakan NPM/Node.js/Docker di server
- JANGAN hard cache audio stream di RAM server
- JANGAN biarkan log melebihi 2MB
- JANGAN panic saat disk penuh: fallback ke stderr

## ✅ Quality Standards
- RAM usage <25MB saat idle, CPU <30% saat idle/streaming
- Binary release **< 15 MB** (feature `local-audio` tetap dormant secara default)
- UI load <50ms (kunjungan ke-2)
- Zero crash, zero segfault, graceful shutdown tanpa data loss

## 🚀 Release & Version Sync Rules
- **Branch**: `main` (rilis stabil `x.0.y`) | `nightly-dev` (pengembangan aktif `x.1.y` / `x.2.y`)
- **Sinkronisasi File Wajib** setiap update versi:
  1. `Cargo.toml` (`version`)
  2. `src/server/api.rs` (`HealthResponse.version` via `CARGO_PKG_VERSION`)
  3. `web/index.html` (`?v=...`, badge versi)
  4. `web/sw.js` (header versi cleanup)
  5. `web/app.js` (`APP_RELEASE_GUIDE` dan header versi)
  6. `scripts/install.sh`, `scripts/uninstall.sh` (`SENANDUNG_VERSION`), `.github/workflows/build.yml` fallback tag, `CHANGELOG.md`, `RELEASE_NOTES.md`, `PROJECT_MAP.md`, `README.md`
- **Changelog & Uninstaller Per Versi (Wajib mulai v3.5.2 ke atas)**:
  - Setiap rilis baru wajib menambah entri di paling atas `CHANGELOG.md`, menyinkronkan `README.md`, menaikkan `SENANDUNG_VERSION` di `scripts/uninstall.sh`, dan mempublikasikan `uninstall.sh` beserta `uninstall-senandung-v<X.Y.Z>.sh` di aset GitHub Release (jangan mengubah rilis lama di bawah `v3.5.2`).
- **CI/CD**: Jangan hardcode `tag_name` versi lama di `.github/workflows/build.yml` (gunakan ref dinamis).
- **Verifikasi Wajib**: `cargo test`, `bash -n scripts/install.sh scripts/uninstall.sh`, dan `cargo build --release` sebelum commit/push.

## 🧭 Mandatory Update Popup & Tutorial Rule (AI Wajib Mematuhi)
Setiap kali AI atau kontributor membuat pembaruan versi Senandung (baik Major `X.0.0` maupun Minor `x.Y.0`), **WAJIB** memperbarui objek `APP_RELEASE_GUIDE` di `web/app.js` sebelum rilis:
1. **Update `version` & `type`**: Isi `version` sesuai `Cargo.toml` dan `type` (`'major'`, `'minor'`, atau `'patch'`).
2. **Popup "Apa yang Baru" (`changes`)**: Tulis daftar perubahan ringkas dalam Bahasa Indonesia yang jelas agar pengguna langsung melihat apa saja yang berubah saat aplikasi mendeteksi versi baru via `localStorage` (`senandung_last_seen_version`).
3. **Jika Rilis Major (`X.0.0`) atau Pengguna Baru (`first_run`)**:
   - Wajib menampilkan popup perubahan **dan** mewajibkan panduan pemakaian lengkap (`fullTourSteps`).
   - Pastikan seluruh alur utama (Beranda, Eksplorasi, Playlist, Room, Mode Fokus/Lirik, Pengaturan) tercantum dan selector CSS-nya valid.
4. **Jika Rilis Minor (`x.Y.0`)**:
   - Wajib mengisi `minorTourSteps` berisi langkah interaktif khusus untuk fitur yang baru ditambahkan beserta cara pakainya.
   - Wajib menambahkan fitur baru tersebut ke dalam `fullTourSteps` agar panduan lengkap selalu mutakhir.
5. **Validasi**: Pastikan setiap `selector` di `minorTourSteps` dan `fullTourSteps` ada di DOM `web/index.html` dan memiliki fallback centered-card bila tersembunyi di layar kecil.
