# Senandung v3.5.1 (Lyrics, Resilient Download & Native Linux Edition)

> Ultra-Lightweight Self-Hosted Music Server & PWA with Multi-Device Audio Sync

Senandung **v3.5.1** adalah server musik self-hosted berarsitektur **Rust (Axum + Sled)** yang berjalan langsung (*native*) di Linux tanpa container maupun orkestrator eksternal, cocok untuk STB/SBC ARM (`HG680P`, `Odroid`, `Raspberry Pi`), server Debian/Ubuntu, maupun desktop Linux (`x86_64`).

---

## Fitur Utama

1. **Native Linux Mandiri (System Service & User Mode)**:
   - Dapat dipasang sebagai systemd system service (`/etc/systemd/system/senandung.service` + `/etc/senandung/senandung.env`) maupun non-root user mode (`--user` + direktori XDG `~/.local/share/senandung` & `~/Music/senandung`).
   - Binary release tunggal ringan (`< 15 MB`) dengan aset UI ter-embed di dalam binary (`rust-embed`).
2. **Mode Solo & Live Room Multi-Device Audio Sync**:
   - Mode **Solo** berjalan mandiri tanpa terhubung ke siaran Room lain.
   - Mode **Live Room** menggunakan multi-sample median NTP offset, jitter buffer `100ms`, penjadwalan HTML5 Audio, koreksi drift otomatis, serta aksi `add_track`, `next_track`, dan `prev_track` terotorisasi server.
3. **YouTube Explorer & Resilient Downloader (4 Opsi x 3 Percobaan)**:
   - Pencarian cepat via YouTube Innertube API dengan fallback `yt-dlp`, plus worker unduhan paralel terbatas (`Semaphore(2)` + `nice -n 19` + `ionice -c 3`) dan deduplikasi atomik agar lagu yang sama tidak diunduh dua kali.
   - Mendukung **4 strategi fallback x 3 percobaan** dengan deteksi otomatis JS runtime (`deno`/`node`/`qjs`/`bun`), `--cookies` (`SENANDUNG_COOKIES_FILE`), dan progres langsung `"Opsi X/4 · Percobaan Y/3"`.
   - **Auto-Reroute Penyimpanan**: Jika lokasi penyimpanan musik utama tidak terpasang/terbaca, otomatis beralih ke folder cadangan dan memigrasi file kembali sambil mempertahankan metadata judul & artis asli.
4. **Lirik Sinkron 9 Sumber, Romanisasi & Terjemahan**:
   - Proxy lirik Rust (`GET /api/v1/lyrics`, `POST /api/v1/lyrics/translate`) dengan cache Sled dan dukungan LRC, Enhanced LRC (kata), serta TTML (suku kata).
   - 9 sumber yang dapat diatur urutan prioritasnya: `Lokal (.lrc)`, `Better Lyrics`, `Unison`, `BiniLyrics`, `LRCLib`, `NetEase Cloud Music`, `KuGou (Legato)`, `QQ Music (Portato)`, dan `YouTube Music`.
5. **Admin PIN & Pertanyaan Keamanan (Lupa PIN)**:
   - Pemakaian harian (putar lagu, unduh dari YouTube, gabung Room, kelola isi playlist, pindai ulang folder) **bebas tanpa PIN**.
   - **Admin PIN** (salted SHA-256) hanya melindungi aksi administratif: membuat & menghapus Live Room, menghapus lagu secara permanen dari disk & DB, menghapus playlist kustom, migrasi playlist, serta mengubah Admin PIN.
   - Mendukung setup pertanyaan keamanan untuk reset PIN via web UI (`Lupa Admin PIN?`), serta flag darurat `--reset-admin` melalui terminal Linux.
6. **3-Tier Caching & Perlindungan SD Card**:
   - Asset statis dari RAM (`ETag`), cache HTTP & Service Worker PWA (`v3.5.1`), LRU disk cache thumbnail terikat (`SENANDUNG_THUMB_CACHE_MB`), streaming audio chunk **8 KB** dengan HTTP Range penuh (`206` & `416`, tanpa kompresi CPU), dan database `sled` dengan flush berkala 5 detik.
7. **Antarmuka PWA Onyx (Gelap & Terang, 4 Mode + Auto-Tablet Lanskap)**:
   - Navigasi 5 tab (**Beranda**, **Eksplorasi**, **Playlist**, **Room**, **Pengaturan**), tombol Lirik di Player Bar, animasi sentuh & latar warna ambient dinamis, popup *Apa yang Baru* + *Hybrid Smart Tour* otomatis, serta 4 pilihan mode (**Otomatis**, **Desktop**, **Tablet**, **Ponsel** dengan Auto-Tablet saat ponsel diputar mendatar).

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

### 3. Uninstall

**One-Liner (Tanpa Clone Repo):**
```bash
# System Service (menggunakan curl):
bash <(curl -fsSL https://raw.githubusercontent.com/faisalfa123/Senandung/main/scripts/uninstall.sh)

# System Service (menggunakan wget):
wget -qO /tmp/senandung-uninstall.sh https://raw.githubusercontent.com/faisalfa123/Senandung/main/scripts/uninstall.sh && bash /tmp/senandung-uninstall.sh && rm -f /tmp/senandung-uninstall.sh

# Non-Root User Mode:
bash <(curl -fsSL https://raw.githubusercontent.com/faisalfa123/Senandung/main/scripts/uninstall.sh) --user
```
> **Catatan:** Gunakan `bash <(curl ...)` (bukan `curl ... | bash`) agar `sudo` tetap dapat meminta password secara interaktif saat menghapus System Service.

**Dari Repo Lokal:**
```bash
bash scripts/uninstall.sh          # Hapus binary & systemd unit (data tetap aman)
bash scripts/uninstall.sh --user   # Hapus instalasi user mode
```
Tambahkan `--purge` untuk ikut menghapus database `state.db`, cache, log, dan file `.env` (koleksi musik Anda tetap tidak disentuh).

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

## REST API Endpoints (v3.5.1)

| Endpoint | Method | Auth | Deskripsi |
| :--- | :--- | :--- | :--- |
| `/api/v1/health` | `GET` | Publik | Status server, versi, path penyimpanan, & status Admin |
| `/api/v1/search?q={query}` | `GET` | Publik | Cari lagu via Innertube / `yt-dlp` |
| `/api/v1/tracks` | `GET` | Publik | Pindai & daftar semua lagu lokal |
| `/api/v1/tracks/{id}` | `DELETE` | `X-Admin-Pin` | Hapus lagu secara permanen dari disk, DB, Room, & Playlist |
| `/api/v1/stream/{track_id}` | `GET` | Publik | Stream audio 8KB dengan HTTP Range (`206` / `416`) |
| `/api/v1/thumbnail/{id}` | `GET` | Publik | Ambil thumbnail lagu dari LRU disk cache (fallback SVG `no-store`) |
| `/api/v1/lyrics` | `GET` | Publik | Resolusi lirik sinkron 9 sumber (`.lrc` lokal valid -> YouTube Music #1 online, dll.) |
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

---

## Pohon Kerja Proyek

```text
Senandung/
├── .github/workflows/build.yml   # CI/CD build & release multi-arch Linux (x86_64, arm64, armv7l)
├── Cargo.toml                    # Konfigurasi crate Rust (v3.5.1, sha2, sled, axum)
├── scripts/
│   ├── install.sh                # Installer Native Linux (systemd system & --user non-root)
│   └── uninstall.sh              # Uninstaller systemd unit & opsi --purge
├── src/
│   ├── main.rs                   # Entry point CLI, startup scan, & bind server HTTP/WS
│   ├── lib.rs                    # Ekspor modul library untuk integration tests
│   ├── core/
│   │   ├── admin.rs              # Admin PIN (salted SHA-256), 5 pertanyaan keamanan, & rate limiter
│   │   ├── audio_engine.rs       # [DORMANT] Fitur opsional local-audio (symphonia/cpal)
│   │   ├── cache.rs              # Non-blocking LRU disk cache thumbnail
│   │   ├── db.rs                 # Sled embedded DB (tracks, rooms, playlists, admin_v3, lyrics_cache_v3)
│   │   ├── state.rs              # AppState, RoomState, & broadcast sinkronisasi
│   │   └── sync.rs               # Kalkulasi median NTP offset & jitter buffer 100ms
│   ├── logging/mod.rs            # Tracing logger + rotasi maks 2MB + fallback stderr
│   ├── server/
│   │   ├── mod.rs                # Router Axum, CORS, & pemisahan CompressionLayer dari stream
│   │   ├── api.rs                # REST API (Admin, Room, Playlist, Track, Lyrics, Stream Range 206/416)
│   │   ├── lyrics.rs             # Proxy lirik 9 sumber, parser LRC/TTML, romanisasi & terjemahan
│   │   ├── downloader.rs         # Worker unduhan paralel (4 opsi x 3 percobaan, yt-dlp + ffmpeg)
│   │   ├── static_cache.rs       # Serve aset UI dari RAM (rust-embed + ETag)
│   │   └── ws.rs                 # WebSocket Live Room sync & isolasi Mode Solo
│   └── utils/system.rs           # Parser .env, XDG/Linux defaults, --check, & storage scanner
├── tests/
│   ├── admin_and_api_test.rs     # Uji integrasi Admin PIN, CRUD, WS isolasi, & real-TCP HTTP
│   └── streaming_test.rs         # Uji HTTP Range 206/416 tanpa kompresi
└── web/
    ├── index.html                # Antarmuka PWA Onyx (5 Tab, Modal Admin/Room/NowPlaying, Sheet)
    ├── app.js                    # HTML5 Audio Engine, Tema Dark/Light, Solo/Room Sync, & Admin
    ├── style.css                 # Styling Onyx Dark/Light & responsif 3-state (Desktop/Tablet/Mobile)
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
    F -->|"GET /api/v1/stream/:id"| H["Stream Audio 8KB (HTTP Range 206/416, Tanpa Kompresi)"]
    F -->|"POST /api/v1/download"| I["Download Worker (Semaphore 2, yt-dlp + ffmpeg, nice/ionice)"]
    I --> J["Simpan ke Musik Utama / Fallback & Update DB"]

    F -->|"Mode Solo (Default)"| K["Antrean Lokal Browser + HTML5 Audio"]
    F -->|"Gabung Live Room (/ws)"| L["Sinkronisasi Multi-Device (NTP Offset + Jitter 100ms)"]

    F -->|"Aksi Terproteksi<br/>(Buat/Hapus Room, Hapus Lagu/Playlist, Ubah PIN)"| M["Validasi Header X-Admin-Pin + Rate Limiter (5x/60s)"]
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
