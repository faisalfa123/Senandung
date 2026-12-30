# Senandung v3.5.3 (Synced Lyrics 60fps, Split Focus Drawer & Concert Poster Edition)

> Ultra-Lightweight Self-Hosted Music Server & PWA with Multi-Device Audio Sync

Senandung **v3.5.3** adalah server musik self-hosted berarsitektur **Rust (Axum + Sled)** yang berjalan langsung (*native*) di Linux tanpa container maupun orkestrator eksternal, cocok untuk STB/SBC ARM (`HG680P`, `Odroid`, `Raspberry Pi`), server Debian/Ubuntu, maupun desktop Linux (`x86_64`). Riwayat lengkap perubahan tersedia di [CHANGELOG.md](./CHANGELOG.md).

---

## Fitur Utama

1. **Native Linux Mandiri (System Service & User Mode)**:
   - Dapat dipasang sebagai systemd system service (`/etc/systemd/system/senandung.service` + `/etc/senandung/senandung.env`) maupun non-root user mode (`--user` + direktori XDG `~/.local/share/senandung` & `~/Music/senandung`).
   - Binary release tunggal ringan (`< 15 MB`) dengan aset UI ter-embed di dalam binary (`rust-embed`).
2. **Mode Solo, Batch Playlist & Live Room Multi-Device Audio Sync**:
   - Mode **Solo** berjalan mandiri dengan 3 alur tambah playlist massal (`+ Playlist` pemilih multi-target, `Pilih Banyak` di Beranda, dan `+ Tambah Banyak` dengan pencarian di tab Playlist).
   - Mode **Live Room** tahan kunci layar (tersimpan di `localStorage` dan otomatis tersambung ulang), memakai jitter buffer `350ms`, filter SNTP RTT terendah (median 3 dari 8 sampel terbaik + re-ping tiap 15 detik), `server_now_ms`, deduplikasi perangkat, serta koreksi tempo halus `playbackRate` (`0.985` sampai `1.015`).
3. **YouTube Explorer & Resilient Downloader (4 Opsi x 3 Percobaan)**:
   - Pencarian cepat via YouTube Innertube API dengan fallback `yt-dlp`, plus worker unduhan paralel terbatas (`Semaphore(2)` + `nice -n 19` + `ionice -c 3`) dan deduplikasi atomik agar lagu yang sama tidak diunduh dua kali.
   - Mendukung **4 strategi fallback x 3 percobaan** dengan deteksi otomatis JS runtime (`deno`/`node`/`qjs`/`bun`), `--cookies` (`SENANDUNG_COOKIES_FILE`), dan progres langsung `"Opsi X/4 · Percobaan Y/3"`.
   - **Auto-Reroute Penyimpanan**: Jika lokasi penyimpanan musik utama tidak terpasang/terbaca, otomatis beralih ke folder cadangan dan memigrasi file kembali sambil mempertahankan metadata judul & artis asli.
4. **Lirik Sinkron 60fps, 9 Sumber, Offset Per-Lagu (`Paskan`), Romanisasi & Terjemahan**:
   - Proxy lirik Rust (`GET /api/v1/lyrics`, `POST /api/v1/lyrics/translate`) dengan prioritas lirik sinkron asli (`syllable` > `word` > `line`), pembersihan tag metadata LRC (`[ti:]`, `[ar:]`, `[offset:]`), koreksi tanda offset, pencocokan durasi kandidat LRCLib/NetEase/KuGou, serta auto-upgrade `.lrc` lama.
   - Highlight 60fps (`requestAnimationFrame`), penyimpanan offset per-lagu (`-250ms`/`+250ms`, ketuk label untuk reset), dan tombol 1-ketuk `Paskan` untuk menyejajarkan lirik ke detik audio saat ini.
   - 9 sumber yang dapat diatur urutan prioritasnya: `Lokal (.lrc)`, `YouTube Music`, `Better Lyrics`, `Unison`, `BiniLyrics`, `LRCLib`, `NetEase Cloud Music`, `KuGou (Legato)`, dan `QQ Music (Portato)`.
5. **Sistem Akun (Username + PIN 6 Digit), Mode Guest Lokal & Admin PIN**:
   - **Mode Guest** aktif secara default dan hanya menyimpan playlist serta riwayat lagu di penyimpanan browser lokal (tidak menyentuh playlist server).
   - **Akun** (`Username + PIN 6 digit`, salted SHA-256) menyinkronkan playlist dan riwayat lintas perangkat lewat `/api/v1/me/*`, serta mengimpor playlist lama server secara otomatis pada akun pertama yang dibuat.
   - **Admin PIN** melindungi pembuatan/penghapusan Live Room, penghapusan lagu permanen (termasuk pembersihan dari data akun), kunci/buka pendaftaran akun baru (`/api/v1/admin/registration`), migrasi playlist, dan perubahan PIN (lengkap dengan pertanyaan keamanan & `--reset-admin`).
6. **3-Tier Caching, Streaming 64 KB & Audio Layar Mati iPhone**:
   - Asset statis dari RAM (`ETag`), LRU disk cache thumbnail terikat (`SENANDUNG_THUMB_CACHE_MB`), streaming audio chunk **64 KB** dengan HTTP Range penuh (`206` & `416`, tanpa kompresi CPU) dan `Cache-Control: private, max-age=3600`, serta database `sled` dengan flush berkala 5 detik.
   - Memakai elemen DOM `<audio id="senandung-audio" playsinline webkit-playsinline>`, meta tag PWA iOS, URL sampul absolut, dan pembaruan posisi `MediaSession`.
7. **Antarmuka PWA Onyx Concert Poster (Gelap & Terang, Mode Fokus Terpisah & Tur 7 Langkah)**:
   - Navigasi 5 tab (**Beranda**, **Eksplorasi**, **Playlist**, **Room**, **Pengaturan**), pengelompokan cerdas Grup Band & Album dengan banner kategori aktif, palet ambien 2 warna dinamis dari sampul, dan auto-crop thumbnail YouTube 4:3.
   - Layar **Mode Fokus Musik** terpisah dari **Panel Detail** (`Lirik | Antrean | Info`) dengan bar pemicu bawah di ponsel (ketuk/geser naik, mini-header untuk kembali) dan tombol perluas panel di Desktop/Tablet.
   - Popup *Apa yang Baru* otomatis dan **Tur Interaktif 7 Langkah Anti-Tumpang-Tindih** (kartu selalu mengambang di atas kontrol bawah dengan panah penunjuk).

---

## Instalasi Native Linux

### 0. Sekali Jalan (One-Liner Installer)

**System Service (Server / STB / SBC, butuh `sudo`/root):**
```bash
# Menggunakan curl:
curl -fsSL https://raw.githubusercontent.com/faisalfa123/Senandung/main/scripts/install.sh | bash

# Atau menggunakan wget:
wget -qO- https://raw.githubusercontent.com/faisalfa123/Senandung/main/scripts/install.sh | bash
```

**Non-Root User Mode (Desktop / Tanpa `sudo`):**
```bash
# Menggunakan curl:
curl -fsSL https://raw.githubusercontent.com/faisalfa123/Senandung/main/scripts/install.sh | bash -s -- --user

# Atau menggunakan wget:
wget -qO- https://raw.githubusercontent.com/faisalfa123/Senandung/main/scripts/install.sh | bash -s -- --user
```

### 1. System Service (Dari Repo Lokal)
```bash
chmod +x scripts/install.sh scripts/uninstall.sh
./scripts/install.sh
```
Installer akan mendeteksi arsitektur (`x86_64`, `aarch64`/`arm64`, `armv7l`), memeriksa `curl`, `ffmpeg`, dan `yt-dlp`, memasang binary ke `/usr/local/bin/senandung`, membuat konfigurasi `/etc/senandung/senandung.env`, dan menjalankan `senandung.service`.

### 2. Non-Root User Mode (Dari Repo Lokal)
```bash
./scripts/install.sh --user
```
Memasang binary ke `~/.local/bin/senandung`, konfigurasi ke `~/.config/senandung/config.env`, dan service ke `~/.config/systemd/user/senandung.service`.

### 3. Uninstall (Per Versi mulai v3.5.2)

Sejak `v3.5.2`, `scripts/install.sh` ikut memasang perintah `senandung-uninstall` dan setiap rilis GitHub menyertakan aset `uninstall.sh` serta `uninstall-senandung-v<X.Y.Z>.sh` (rilis lama di bawah `v3.5.2` tetap dibiarkan apa adanya).

**Menggunakan Wrapper Lokal:**
```bash
senandung-uninstall --version      # Cek versi skrip uninstaller
senandung-uninstall                # Hapus binary & systemd unit System Mode (data tetap aman)
senandung-uninstall --user         # Hapus instalasi non-root User Mode
```

**Mengunduh Uninstaller Sesuai Versi dari GitHub Releases:**
```bash
# System Service (contoh v3.5.3):
bash <(curl -fsSL https://github.com/faisalfa123/Senandung/releases/download/v3.5.3/uninstall-senandung-v3.5.3.sh)

# Non-Root User Mode:
bash <(curl -fsSL https://github.com/faisalfa123/Senandung/releases/download/v3.5.3/uninstall-senandung-v3.5.3.sh) --user
```

**One-Liner dari Branch Utama / Repo Lokal:**
```bash
bash <(curl -fsSL https://raw.githubusercontent.com/faisalfa123/Senandung/main/scripts/uninstall.sh)
bash scripts/uninstall.sh --user
```
> **Catatan:** Gunakan `bash <(curl ...)` (bukan `curl ... | bash`) agar `sudo` tetap dapat meminta password secara interaktif saat menghapus System Service. Tambahkan `--purge` untuk ikut menghapus database `state.db`, cache, log, dan file `.env` (koleksi musik Anda tetap tidak disentuh).

---

## Kompilasi dari Source

Pastikan toolchain Rust (`cargo` dan `rustc`) terpasang:

```bash
cargo build --release
./target/release/senandung --check
./target/release/senandung --port 8989 --data-dir ./data --music-dir ~/Music/senandung
```

Untuk mengaktifkan fitur opsional `local-audio` (`symphonia` & `cpal`):
```bash
cargo build --release --features local-audio
```

---

## CLI Flags, File `.env` & Environment Variables

Urutan prioritas konfigurasi: **CLI Flags > OS Environment Variables > File `.env` > Default Linux/XDG**.

| Flag CLI | Environment Variable | Default | Deskripsi |
| :--- | :--- | :--- | :--- |
| `--host` | `HOST` / `SENANDUNG_HOST` | `0.0.0.0` | Alamat IP bind HTTP & WebSocket |
| `--port`, `-p` | `PORT` / `SENANDUNG_PORT` | `8989` | Port server |
| `--data-dir`, `-d` | `DATA_DIR` / `STATE_DIRECTORY` | `/var/lib/senandung` atau `~/.local/share/senandung` | Lokasi `state.db` & fallback |
| `--music-dir`, `-m` | `SENANDUNG_MUSIC_DIR` / `MUSIC_DIR` | `/mnt/hdd1/senandung`, `~/Music/senandung`, atau `DATA_DIR/tracks` | Lokasi utama penyimpanan file audio |
| `--fallback-music-dir` | `SENANDUNG_FALLBACK_MUSIC_DIR` | `DATA_DIR/tracks` | Direktori cadangan jika penyimpanan utama lepas |
| `--cache-dir` | `CACHE_DIR` / `SENANDUNG_CACHE_DIR` | `/var/cache/senandung` atau `~/.cache/senandung` | Lokasi LRU disk cache thumbnail |
| `--env-file`, `--config` | `SENANDUNG_ENV_FILE` | `/etc/senandung/senandung.env` atau `~/.config/senandung/config.env` | Path file konfigurasi key-value `.env` |
| `--log-file` | `SENANDUNG_LOG_FILE=1` | `false` (`stderr`) | Tulis log ke file dengan rotasi maks 2 MB |
| `--log-dir` | `SENANDUNG_LOG_DIR` | `/var/log/senandung` atau `DATA_DIR/logs` | Direktori log file |
| `--admin-pin` | `SENANDUNG_ADMIN_PIN` | - | Seed Admin PIN awal (jika belum ada di DB) |
| - | `SENANDUNG_RECOVERY_QUESTION` / `ANSWER` | - | Seed pertanyaan keamanan awal |
| `--cookies` | `SENANDUNG_COOKIES_FILE` / `YT_COOKIES_FILE` | - | File cookies opsional (`cookies.txt`) untuk `yt-dlp` |
| - | `SENANDUNG_BETTER_LYRICS_API_KEY` | - | API key opsional untuk penyedia Better Lyrics |
| - | `SENANDUNG_THUMB_CACHE_MB` | `20` | Kapasitas disk cache thumbnail (1-100 MB) |
| `--check` / `doctor` | - | - | Cek dependensi (`yt-dlp`, `ffmpeg`, `curl`, JS runtime), izin folder, & port |
| `--reset-admin` | - | - | Hapus Admin PIN & pertanyaan keamanan dari DB secara darurat |
| `--version`, `-V` | - | - | Tampilkan versi Senandung |

---

## REST API Endpoints (v3.5.3)

| Endpoint | Method | Auth | Deskripsi |
| :--- | :--- | :--- | :--- |
| `/api/v1/health` | `GET` | Publik | Status server, versi, path penyimpanan, & status Admin |
| `/api/v1/search?q={query}` | `GET` | Publik | Cari lagu via Innertube / `yt-dlp` |
| `/api/v1/tracks` | `GET` | Publik | Pindai & daftar semua lagu lokal |
| `/api/v1/tracks/{id}` | `DELETE` | `X-Admin-Pin` | Hapus lagu secara permanen dari disk, DB, Room, & Playlist |
| `/api/v1/stream/{track_id}` | `GET` | Publik | Stream audio 64KB dengan HTTP Range (`206` / `416`) & `Cache-Control: private, max-age=3600` |
| `/api/v1/thumbnail/{id}` | `GET` | Publik | Ambil thumbnail lagu dari LRU disk cache (fallback SVG `no-store`) |
| `/api/v1/lyrics` | `GET` | Publik | Resolusi lirik sinkron 9 sumber (prioritas sinkron asli, pembersih tag LRC, koreksi offset) |
| `/api/v1/lyrics/status` | `GET` | Publik | Ringkasan kelengkapan lirik pustaka (`has_lyrics`, `pending`, `no_lyrics`) |
| `/api/v1/lyrics/backfill` | `POST` | Publik | Picu pengecekan ulang lirik lagu yang belum tersedia di background (maks 2x) |
| `/api/v1/lyrics/translate` | `POST` | Publik | Terjemahan & romanisasi baris lirik dengan cache Sled |
| `/api/v1/download` | `POST` | Publik | Antrekan unduhan baru (fallback 4 opsi x 3 percobaan, terdeduplikasi) |
| `/api/v1/downloads` | `GET` | Publik | Daftar antrian, progres percobaan langsung, & riwayat unduhan |
| `/api/v1/rooms` | `GET` | Publik | Daftar Live Room yang tersedia beserta jumlah pendengar |
| `/api/v1/rooms` | `POST` | `X-Admin-Pin` | Buat Live Room baru |
| `/api/v1/rooms/{id}` | `DELETE` | `X-Admin-Pin` | Hapus Live Room (selain `Lobby`) |
| `/api/v1/playlists` | `GET` / `POST` | Publik | List atau buat playlist kustom kosong baru |
| `/api/v1/playlists/{name}/tracks` | `POST` | Publik | Tambah track ke playlist kustom |
| `/api/v1/playlists/{name}/tracks/{id}` | `DELETE` | Publik | Keluarkan track dari playlist (`404` jika playlist tidak ada) |
| `/api/v1/playlists/{name}` | `DELETE` | `X-Admin-Pin` | Hapus playlist kustom (atau kosongkan `Favorit`) |
| `/api/v1/migrate-playlists` | `POST` | `X-Admin-Pin` | Migrasi playlist lokal ke database server |
| `/api/v1/admin/status` | `GET` | Publik | Cek status setup Admin & daftar pertanyaan keamanan |
| `/api/v1/admin/setup` | `POST` | Setup Awal | Set Admin PIN & pertanyaan keamanan pertama kali |
| `/api/v1/admin/verify` | `POST` | `X-Admin-Pin` | Verifikasi Admin PIN (rate-limited) |
| `/api/v1/admin/recovery-setup` | `POST` | `X-Admin-Pin` | Atur pertanyaan keamanan jika sebelumnya di-seed via env |
| `/api/v1/admin/change-pin` | `POST` | `X-Admin-Pin` | Ubah Admin PIN |
| `/api/v1/admin/reset-pin` | `POST` | Pertanyaan Keamanan | Reset Admin PIN lewat jawaban pertanyaan keamanan (rate-limited) |
| `/api/v1/admin/registration` | `POST` | `X-Admin-Pin` | Kunci atau buka pendaftaran akun pengguna baru |
| `/api/v1/auth/status` | `GET` | Publik | Status keterbukaan pendaftaran akun & jumlah akun |
| `/api/v1/auth/register` | `POST` | Publik (jika dibuka) | Daftar akun (`Username` + PIN 6 digit); akun pertama mengimpor playlist lama |
| `/api/v1/auth/login` | `POST` | Publik | Masuk akun (rate-limited) & dapatkan token sesi |
| `/api/v1/auth/logout` | `POST` | `X-Session-Token` | Hapus sesi akun aktif |
| `/api/v1/auth/me` | `GET` | `X-Session-Token` | Informasi akun yang sedang masuk |
| `/api/v1/me/playlists` | `GET` / `POST` | `X-Session-Token` | Daftar atau buat playlist pribadi milik akun |
| `/api/v1/me/playlists/{name}/tracks` | `POST` | `X-Session-Token` | Tambah 1 lagu ke playlist akun |
| `/api/v1/me/playlists/{name}/tracks/batch` | `POST` | `X-Session-Token` | Tambah banyak lagu sekaligus ke playlist akun |
| `/api/v1/me/playlists/{name}/tracks/{id}` | `DELETE` | `X-Session-Token` | Hapus 1 lagu dari playlist akun |
| `/api/v1/me/playlists/{name}` | `DELETE` | `X-Session-Token` | Hapus playlist akun (atau kosongkan `Favorit`) |
| `/api/v1/me/history` | `GET` / `POST` / `DELETE` | `X-Session-Token` | Ambil, tambah, atau bersihkan riwayat putar akun |

---

## Pohon Kerja Proyek

```text
Senandung/
├── .github/workflows/build.yml   # CI/CD build & release multi-arch + aset uninstall per versi
├── Cargo.toml                    # Konfigurasi crate Rust (v3.5.3, sha2, sled, axum)
├── CHANGELOG.md                  # Catatan perubahan per versi (Keep a Changelog)
├── scripts/
│   ├── install.sh                # Installer Native Linux (system, --user & senandung-uninstall)
│   └── uninstall.sh              # Uninstaller systemd unit (--user, --purge & --version)
├── src/
│   ├── main.rs                   # Entry point CLI, startup scan, & bind server HTTP/WS
│   ├── lib.rs                    # Ekspor modul library untuk integration tests
│   ├── core/
│   │   ├── admin.rs              # Admin PIN (salted SHA-256), 5 pertanyaan keamanan, & rate limiter
│   │   ├── auth.rs               # Akun pengguna (Username + PIN 6 digit), sesi & AuthSettings
│   │   ├── audio_engine.rs       # [DORMANT] Fitur opsional local-audio (symphonia/cpal)
│   │   ├── cache.rs              # Non-blocking LRU disk cache thumbnail
│   │   ├── db.rs                 # Sled embedded DB (tracks/rooms/playlists/admin + auth/me trees)
│   │   ├── state.rs              # AppState (auth_limiter), RoomState (server_now_ms) & broadcast
│   │   └── sync.rs               # Jitter buffer 350ms, RTT SNTP helper & median filter
│   ├── logging/mod.rs            # Tracing logger + rotasi maks 2MB + fallback stderr
│   ├── server/
│   │   ├── mod.rs                # Router Axum, CORS, & pemisahan CompressionLayer dari stream
│   │   ├── api.rs                # REST API (Auth, Me Sync, Admin, Room, Lyrics, Stream 64KB Range)
│   │   ├── lyrics.rs             # Proxy lirik 9 sumber, parser LRC/TTML, romanisasi & terjemahan
│   │   ├── downloader.rs         # Worker unduhan paralel (4 opsi x 3 percobaan, yt-dlp + ffmpeg)
│   │   ├── static_cache.rs       # Serve aset UI dari RAM (rust-embed + ETag)
│   │   └── ws.rs                 # WebSocket Live Room sync, server_now_ms & deduplikasi perangkat
│   └── utils/system.rs           # Parser .env, XDG/Linux defaults, --check, & storage scanner
├── tests/
│   ├── admin_and_api_test.rs     # Uji integrasi Auth/Guest/Admin PIN, CRUD, WS & Lyrics
│   └── streaming_test.rs         # Uji HTTP Range 206/416, Cache-Control & tanpa kompresi
└── web/
    ├── index.html                # Antarmuka PWA Onyx (iOS meta, DOM audio, Batch & Modals 9-11)
    ├── app.js                    # Audio/MediaSession iOS, Room persisten, SNTP RTT, Akun & Batch
    ├── style.css                 # Styling Onyx Dark/Light, kartu album seragam & responsif 3-state
    └── sw.js                     # Pembersih Service Worker & cache lama saat upgrade
```

---

## Diagram Aliran Kerja (Flowchart)

```mermaid
flowchart TD
    A["Mulai: senandung CLI / systemd"] --> B["Resolusi Konfigurasi<br/>(CLI > OS Env > .env > Linux/XDG)"]
    B --> C{"Flag Khusus?"}
    C -->|"--check / doctor"| C1["Cek yt-dlp, ffmpeg, curl, izin folder & port"]
    C -->|"--reset-admin"| C2["Hapus Admin PIN & pertanyaan keamanan dari Sled DB"]
    C -->|"Run Server"| D["Buka Sled DB, Seed Admin, & Pindai Direktori Musik"]
    D --> E["Jalankan Axum HTTP/WebSocket Server & Download Worker"]

    E --> F["Klien Browser / PWA (web/)"]
    F -->|"GET / & Aset Statis"| G["RAM Embed (rust-embed + ETag)"]
    F -->|"GET /api/v1/stream/:id"| H["Stream Audio 64KB (Range 206/416 + Cache-Control privat)"]
    F -->|"POST /api/v1/download"| I["Download Worker (Semaphore 2, yt-dlp + ffmpeg, nice/ionice)"]
    I --> J["Simpan ke Musik Utama / Fallback & Update DB"]

    F -->|"Mode Solo (Default: Guest Lokal / Akun Sync)"| K["DOM Audio + Batch Playlist + /api/v1/me/* (jika Akun)"]
    F -->|"Gabung Live Room (/ws)"| L["Room Persisten (SNTP RTT + Jitter 350ms + playbackRate)"]

    F -->|"Aksi Terproteksi<br/>(Buat/Hapus Room, Hapus Lagu, Kunci Daftar, Ubah PIN)"| M["Validasi Header X-Admin-Pin + Rate Limiter (5x/60s)"]
    M -->|"Valid"| N["Eksekusi Perubahan ke State & Sled DB"]
    M -->|"Salah / Terkunci"| O["Tolak (401/403/429) atau Reset via Pertanyaan Keamanan"]
```

---

## Troubleshooting

### Lagu di Folder Musik Tidak Terdeteksi
1. Cek path folder musik yang aktif lewat diagnostik:
   ```bash
   sudo -u senandung /usr/local/bin/senandung --check --env-file /etc/senandung/senandung.env
   ```
2. Pastikan `SENANDUNG_MUSIC_DIR` di `/etc/senandung/senandung.env` (atau `~/.config/senandung/config.env` untuk `--user`) sudah mengarah ke folder lagu Anda.
3. Untuk System Service (`User=senandung`), pastikan user `senandung` memiliki izin baca ke folder musik tersebut (dan folder induknya tidak terkunci `700`):
   ```bash
   sudo chown -R senandung:senandung /path/ke/folder/musik
   sudo systemctl restart senandung.service
   ```

---

## Lisensi
MIT License - Hak Cipta © Fais-Alfa (`faisalfa123`).
