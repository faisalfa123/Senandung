# Release Notes - Senandung v3.5.3 (Synced Lyrics 60fps, Split Focus Drawer & Concert Poster Edition)

**Tanggal Rilis:** 30 Desember 2026
**Status:** Native Linux Patch / Bugfix & Visual Refresh Release (`v3.5.3`)

## Ringkasan Perubahan (v3.5.3)

- **Sinkronisasi Lirik 60fps, Pembersih Metadata LRC & Offset Per-Lagu (`Paskan`):** Prioritas lirik sinkron asli (`syllable` > `word` > `line`) lintas penyedia, pembersihan tag `[ti:]`/`[ar:]`/`[al:]`/`[by:]`/`[offset:]` (termasuk BOM UTF-8), koreksi tanda `[offset:]`, pemilihan kandidat berdasar kedekatan durasi di LRCLib/NetEase/KuGou, auto-upgrade sidecar `.lrc` lama, loop `requestAnimationFrame` 60fps, kontrol `-250ms`/`+250ms` per lagu (ketuk label untuk reset), dan tombol 1-ketuk `Paskan`.
- **Mode Fokus Musik Terpisah & Panel Detail:** Di ponsel, Fokus Musik mengisi penuh `100dvh` dengan bar pemicu penghubung `Lirik | Antrean | Info` di bagian bawah. Ketuk tab atau geser ke atas untuk membuka panel detail layar penuh dengan mini-header dan tombol kembali; di Desktop/Tablet tersedia tombol perluas panel detail.
- **Penyegaran Visual Ekspresif Poster Konser:** Palet ambien 2 warna dinamis dari sampul lagu (tanpa halo ungu default), sapuan ambien Beranda, tipografi poster lebih tegas, animasi spring halus (menghormati `prefers-reduced-motion`), serta auto-crop thumbnail YouTube 4:3 agar bebas garis hitam.
- **Pengelompokan Cerdas Grup Band & Album:** Menggabungkan variasi nama (`GuyonWaton Official` + `Guyon Waton` -> `Guyon Waton`), menyaring label/channel umum (seperti `NAGASWARA`), dan menampilkan banner kategori aktif dengan tombol `Putar Semua` dan `Semua Lagu`.
- **Perbaikan Antrean Live Room:** Menghapus pemutaran lokal prematur saat memilih lagu dari antrean Mode Fokus di dalam Live Room.
- **Panduan Pengguna Baru 7 Langkah Anti-Tumpang-Tindih:** Kartu tutorial tidak lagi menutupi tombol bawah (`#player-bar` atau tab bawah) di layar ponsel kecil berkat penempatan di atas target dengan `max-height` terkunci dan panah penunjuk arah.

---

## Senandung v3.5.2 (Stability, Sync, Batch Playlist & Account Edition)

**Tanggal Rilis:** 30 Desember 2026
**Status:** Native Linux Patch / Bugfix Release (`v3.5.2`)

### Ringkasan Perubahan (v3.5.2)

- **Audio Layar Mati iPhone (iOS PWA):** Menggunakan elemen `<audio id="senandung-audio" preload="auto" playsinline webkit-playsinline>` langsung di DOM, menambahkan meta tag `apple-mobile-web-app-*`, mengonversi URL artwork Media Session ke absolut, dan memperbarui `navigator.mediaSession.setPositionState()` secara berkala.
- **Live Room Tahan Kunci Layar:** Menghapus auto-exit `leaveLiveRoomToSolo(true)` dari event `pagehide`, `beforeunload`, dan `visibilitychange`. Room aktif disimpan di `localStorage` (`senandung_active_room_v1`) dan otomatis menyambung ulang saat WebSocket pulih atau perangkat bangun.
- **Tambah Playlist Massal di Mode Solo:** Menambahkan 3 alur cepat: dialog pemilih multi-playlist (`+ Playlist` + buat playlist baru), mode `Pilih Banyak` dengan checkbox dan bilah aksi mengambang di Beranda, serta tombol `+ Tambah Banyak` dengan pencarian langsung di tab Playlist.
- **Streaming Anti Patah-Patah:** Menaikkan `STREAM_CHUNK_SIZE` dari 8 KB ke 64 KB + header `Cache-Control: private, max-age=3600`, meniadakan pemutaran lokal prematur saat memilih lagu di Room, menambah listener `waiting`/`stalled`/`canplay`/`playing`, dan mengganti hard-seek 0.4 detik menjadi koreksi tempo halus `playbackRate` (`0.985` sampai `1.015`).
- **Sinkronisasi Multi-Perangkat Presisi:** Menaikkan `JITTER_BUFFER_MS` menjadi 350 ms, menambahkan filter SNTP RTT terendah (median 3 dari 8 sampel terbaik) + re-ping tiap 15 detik, menyertakan `server_now_ms` di snapshot Room, deduplikasi perangkat (`client_id` & `device_name`), dan melewati reload/seek saat selisih `< 1.8` detik.
- **Ukuran Kartu Album Seragam:** Mengunci `.ox-shelf-card` di `180px` desktop dan `154px` ponsel (`min-width: 0; overflow: hidden;`) beserta `min-width: 0; width: 100%` pada `.ox-shelf-cover`, `.ox-shelf-sub`, dan `.ox-poster-card` agar nama channel panjang terpotong rapi dengan elipsis.
- **Sistem Akun (Username + PIN 6 Digit) & Mode Guest Lokal:** Menambahkan `src/core/auth.rs`, 5 tree Sled baru, endpoint `/api/v1/auth/*`, `/api/v1/me/playlists*`, `/api/v1/me/history`, dan `/api/v1/admin/registration`. Mode Guest default bersifat lokal browser saja; akun pertama otomatis mengimpor playlist lama server (`custom_playlists_v3`); Admin dapat mengunci/membuka pendaftaran baru dari Panel Admin.
- **Changelog, README & Uninstaller Per Versi:** Menambahkan `CHANGELOG.md`, flag `--version` pada `scripts/uninstall.sh`, pemasangan `senandung-uninstall` oleh `scripts/install.sh`, serta unggahan aset `uninstall.sh` dan `uninstall-senandung-v3.5.2.sh` pada GitHub Releases mulai `v3.5.2` ke atas (rilis lama dibiarkan apa adanya).

---

## Senandung v3.5.1 (Bugfix & Lyrics Experience Edition)

**Tanggal Rilis:** 24 Desember 2026
**Status:** Native Linux Patch / Bugfix Release (`v3.5.1`)

## Ringkasan Perubahan (v3.5.1)

- **Lirik Default YouTube Music & Panduan Kata Aktif:** Mengubah urutan sumber online default menjadi `YouTube Music` #1 (setelah `.lrc` lokal valid), mencoba `timedLyricsData` (`ANDROID_MUSIC`) lalu fallback `WEB_REMIX` dengan estimasi waktu baris proporsional. Menyaring `.lrc` rusak/metadata (seperti `"Format: MP3 (Koleksi Fisik STB)"`), menambahkan interpolasi kata-per-kata otomatis untuk lirik sinkron baris/estimasi, serta opsi **Huruf besar kata aktif** (contoh: `kasih TAU saya`).
- **Animasi Naik/Turun Mode Fokus:** Transisi geser halus dari bawah saat Mode Fokus dibuka dan turun kembali saat ditutup (`Tutup` / `Escape`), menghormati `prefers-reduced-motion`.
- **Sleep Timer di Player Bar Bawah:** Memindahkan `#btn-sleep-timer` dari Pengaturan ke Player Bar bawah (kiri ikon Volume) pada Desktop/Tablet serta menambahkan tombol ikon bulan ringkas di topbar Mode Fokus untuk Ponsel.
- **Mode Admin Tersembunyi:** Menyembunyikan tombol `Admin` di topbar dan Pengaturan bagi pengguna biasa. Akses dibuka via ketuk logo Senandung **5x dalam 3 detik** atau parameter URL `?admin=1` / `#admin`. Badge `Admin Aktif` tampil sebagai penanda saat sudah masuk.
- **Auto-Unduh Lirik & Backfill Pustaka (Maks 2x):** Unduhan YouTube baru otomatis mengambil & menyimpan `.lrc` di samping file audio. Worker ringan di background memeriksa lagu lama saat server start (maksimal 2 percobaan per lagu, menyimpan status `has_lyrics`/`no_lyrics` di Sled `lyrics_meta_v1`), lengkap dengan ringkasan & tombol `Cek Ulang` di Pengaturan (`GET /api/v1/lyrics/status`, `POST /api/v1/lyrics/backfill`).
- **Tata Letak Penuh & Tab Mobile Bergeser:** Menghapus batas `max-width: 820px` di Pengaturan menjadi grid 2 kolom penuh pada layar lebar, merapikan `Offset Global`, melebarkan Mode Fokus, dan menambahkan indikator pil geser mulus pada navigasi bawah ponsel.

---

## Senandung v3.5.0 (Lyrics, Resilient Download & Bugfix Edition)

**Tanggal Rilis:** 24 Desember 2026
**Status:** Native Linux Minor Release (`v3.5.0`)

### Ringkasan Perubahan (v3.5.0)

### 1. Unduhan YouTube 4 Opsi x 3 Percobaan
- Mengganti strategi tunggal `android,web` pada `src/server/downloader.rs` dengan tangga fallback **4 opsi x 3 percobaan per opsi** (maksimal 12 percobaan): Default Auto, Android VR/TV, iOS/MWeb Audio Langsung, dan TV/Embedded Permissive + FFmpeg.
- Menambahkan deteksi otomatis JS runtime (`deno`, `node`, `qjs`, `quickjs`, `bun`) beserta `--remote-components ejs:github` serta dukungan cookies opsional (`--cookies` / `SENANDUNG_COOKIES_FILE`).
- Menampilkan progres langsung `"Opsi X/4 (...) · Percobaan Y/3"` pada antrean unduhan dan tombol kartu Eksplorasi, pembersihan file parsial antar percobaan, serta ringkasan error berbahasa Indonesia yang jelas.

### 2. Tombol Lirik, Panggung Lirik Sinkron 9 Sumber, Romanisasi & Terjemahan
- Menambahkan backend proxy lirik Rust tanpa dependensi crate baru (`src/server/lyrics.rs`) dengan cache Sled (`lyrics_cache_v3` dan `lyrics_trans_v3`), parser LRC/Enhanced LRC/TTML, dan endpoint `GET /api/v1/lyrics` serta `POST /api/v1/lyrics/translate`.
- Mendukung **9 penyedia lirik** yang dapat diaktifkan dan diurutkan (`↑`/`↓`) dari Pengaturan: `Lokal (.lrc)`, `Better Lyrics`, `Unison`, `BiniLyrics`, `LRCLib`, `NetEase Cloud Music`, `KuGou (Legato)`, `QQ Music (Portato)`, dan `YouTube Music`.
- Menambahkan tombol lirik (`#btn-player-lyrics`) di sisi kanan Player Bar Desktop/Tablet serta panel **Lirik** 2 kolom di Mode Fokus dengan animasi skala baris aktif membesar, baris terlewat mengecil/redup, highlight progres kata/suku kata, klik baris untuk seek, tombol `"Kembali ke Lirik Aktif"`, pemilih sumber per lagu, sakelar `Romanisasi`, `Hanya lirik romanisasi`, `Terjemahan`, bahasa tujuan, Gaya Lirik, dan offset global ms.

### 3. Animasi Sentuh & Latar Warna Dinamis
- Menambahkan transisi tekan taktil pada tombol pemutar, geseran halus pada Prev/Next, morph ikon Play/Pause, efek pop pada tombol Favorit, spring transform pada sakelar, serta animasi masuk tab, modal, dan bottom sheet (tanpa animasi loop tanpa henti dan mematuhi `prefers-reduced-motion`).
- Menambahkan latar warna ambient dinamis di Mode Fokus yang mengikuti warna dominan sampul lagu.

### 4. Perbaikan Mode Fokus Mobile, 4 Mode Tampilan & Auto-Tablet Lanskap
- Memperbaiki bug zoom/terpotong di Mode Fokus ponsel (mengubah alignment backdrop ke `flex-start`, memperbaiki grid `minmax(0, 1fr)` dan `min-width: 0`, serta `overflow-wrap: anywhere` untuk judul panjang).
- Mengganti toggle tampilan menjadi 4 pilihan: **Otomatis**, **Desktop**, **Tablet**, dan **Ponsel**. Saat mode `Ponsel` atau `Otomatis` diputar mendatar (`width > height`, `>=560px`, `<=520px`), tata letak otomatis beralih ke **Mode Tablet** dengan rail ringkas dan Mode Fokus 2 kolom.

### 5. Popup "Apa yang Baru", Panduan Pintar (Hybrid Smart Tour) & Aturan AI
- Deteksi otomatis versi baru & pengguna pertama (`senandung_last_seen_version`) menampilkan ringkasan perubahan serta panduan interaktif spotlight (dengan fallback kartu tengah untuk layar sempit).
- Rilis Minor menampilkan tombol `"Mulai Panduan Fitur Baru"` dan `"Panduan Lengkap"`; rilis Major/pertama kali mewajibkan panduan penuh. Menambahkan tombol `"Lihat Apa yang Baru"` dan `"Ulangi Tutorial"` di Pengaturan.
- Menambahkan aturan wajib pembaruan `APP_RELEASE_GUIDE` di `.antigravity/rules.md` dan `.github/RELEASE_RULES.md`.

### 6. Perbaikan 29 Bug Backend & Frontend
- **Backend (#1-#11)**: `RecvError::Lagged` mengirim snapshot segar, validasi `is_room_alive`, debounce 2,5 detik `track_ended`, pencegahan duplikasi/kebangkitan room terhapus, `RemoveTrack` mengirim `PlaybackSync`, `remove_track_globally` menyimpan `play_timestamp`, offload probe disk/DB ke `spawn_blocking` + cache TTL 15 detik, dedup unduhan atomik + `pending_download_rooms`, validasi nama playlist + `playlist_lock` + proteksi PIN di `migrate-playlists`, fallback thumbnail `no-store`, dan perbaikan akuntansi LRU cache.
- **Frontend (#7, #12-#29)**: pemisahan `syncNpProgress()` dari `syncNpModal()`, guard seeking `#np-modal-seek`, koordinasi `pendingRoomPlayTrackId` di Room, `attachOneShotSeek` + `playGeneration` + menjaga mute/volume 0, pembersihan audio/room saat keluar atau room kosong, `AbortController` pencarian Eksplorasi, tracking `myDownloadTaskIds` agar auto-play tidak membajak perangkat lain, seed `ntp_offset_ms` + NTP ping awal instan, perbaikan unlock audio gesture, sinkronisasi kelas sidebar `.collapsed` vs `.expanded-tablet`, penyesuaian `soloTrackIndex` saat hapus lagu & cek `resp.ok` saat buat playlist, aksesibilitas keyboard `#progress-rail`, perbaikan panel antrean unduhan mobile, overflow tablet/mobile topbar, dan perbaikan selector CSS mobile mati.

---

## Senandung v3.4.0 (Onyx UI Edition)

**Tanggal Rilis:** 13 Desember 2026
**Status:** Native Linux Release (`v3.4.0`)

### Ringkasan Perubahan (v3.4.0)

### 1. Pembaruan Antarmuka Onyx (Dark Default & Light Mode)
- Menghadirkan sistem desain **Onyx** (`#060606`, `#1b1918`, aksen coral-red `#ff4e43`) sebagai tema gelap default serta mode terang (`#fbf7f7`, `#ffffff`, `#d60010`) yang dapat diganti langsung dengan preferensi tersimpan (`senandung_theme`) dan token kontras teruji WCAG AA (`>= 4.5:1`).
- Memperbarui identitas visual dengan logo Senandung baru (lingkaran aksen dengan bulan sabit dan bintang), tipografi `Archivo` + `Geist` (non-blocking dengan fallback sistem), serta seluruh ikon menggunakan SVG inline agar UI tetap tampil penuh tanpa internet.

### 2. Navigasi 5 Tab & Tata Letak Responsif 3-State
- Menyatukan navigasi menjadi 5 tab utama berbahasa Indonesia: **Beranda**, **Eksplorasi**, **Playlist**, **Room**, dan **Pengaturan**.
- **Desktop (`>=1100px`)**: bilah sisi kiri mengambang yang dapat dilipat menjadi rail (`76px`), topbar pencarian, serta dok pemutar 3 zona di bagian bawah.
- **Tablet (`768px-1099px`)**: rail ringkas dengan grid responsif 3 kolom.
- **Ponsel (`<768px` atau mode `Ponsel`)**: dok navigasi kaca 5 tab di bagian bawah, mini-player mengambang di atas dok, tombol cepat pencarian Beranda, dan *Track Action Sheet* (`⋯`) untuk mengelola antrean, playlist, maupun penghapusan lagu dengan aman.

### 3. Beranda Editorial & Tab Pengaturan Nyata
- **Beranda**: rak Album & Folder persegi dengan tombol putar cepat, cip filter interaktif, kartu poster 4:5 (menggabungkan Playlist kustom dan Grup Band), serta baris lagu ringkas `52px` untuk *Baru Diputar* dan *Semua Lagu*.
- **Pengaturan**: profil perangkat & pilihan 8 avatar retro, daftar perangkat terhubung Live Room, toggle Tema (Gelap/Terang), mode layar (`Otomatis / Desktop / Ponsel`), *Sleep Timer*, info penyimpanan & pindai ulang pustaka, serta status keamanan Admin PIN dan info server `v3.4.0`.

---

## Senandung v3.3.0 (Native Linux Edition)

**Tanggal Rilis:** 10 Desember 2026
**Status:** Native Linux Release (`v3.3.0`)

### Ringkasan Perubahan (v3.3.0)

### 1. Native Linux Mandiri (Tanpa Integrasi Mastermind)
- Menghapus seluruh integrasi Mastermind (`scripts/mastermind.sh`, `senandung.batasan.toml`, path sandbox khusus, dan skrip/binary lama di `bin/`).
- Mendukung penuh pemasangan dan eksekusi **hybrid native Linux**: sebagai systemd system service (`/etc/senandung/senandung.env` & `/var/lib/senandung`) maupun non-root `--user` service (`~/.config/senandung/config.env`, `~/.local/share/senandung`, `~/Music/senandung`).
- Menambahkan parser file konfigurasi `.env` bawaan, flag `--host`, `--cache-dir`, `--env-file`, `--check` (cek dependensi `yt-dlp`, `ffmpeg`, `curl`, izin folder, dan port), `--reset-admin`, serta `--version` / `--help`.
- Memperbarui `scripts/install.sh` (mendukung mode system & `--user`, deteksi rilis terbaru atau build lokal, dan menaikkan batas memori systemd dari `48M` menjadi `MemoryHigh=128M` / `MemoryMax=512M` agar `yt-dlp` dan `ffmpeg` tidak terkena OOM-kill) serta menambah `scripts/uninstall.sh`.

### 2. Model Keamanan Admin PIN & Pemulihan (Lupa PIN)
- Menghapus Room PIN dari penggunaan harian (memutar lagu, mencari/mengunduh dari YouTube, masuk Room, kontrol antrean, dan pindai folder berjalan bebas tanpa PIN).
- Menambahkan **Admin PIN** (salted SHA-256 + rate-limiter) khusus untuk aksi administratif: membuat & menghapus Live Room, menghapus lagu secara permanen dari disk & database, menghapus playlist kustom, dan mengubah Admin PIN.
- Menambahkan setup pertanyaan keamanan (5 pilihan pertanyaan) saat konfigurasi awal atau pasca-unlock, lengkap dengan alur **Lupa Admin PIN?** di antarmuka web dan `--reset-admin` di terminal Linux.

### 3. Perbaikan Bug Backend & Frontend
- **WebSocket & Sinkronisasi**: Mengisolasi penuh Mode Solo dari broadcast Room sebelum `join_room`, menambah aksi `add_track` & `prev_track`, memperbaiki pergeseran `current_track_index` saat hapus/reorder antrean Room, menghilangkan double-broadcast playlist, dan menghapus bias `+100ms` saat klien terlambat bergabung.
- **Streaming & Performa**: Memisahkan endpoint `/api/v1/stream/:track_id` dari middleware kompresi gzip/brotli, mendukung suffix range dan respons `416 Range Not Satisfiable`, memindahkan pemindaian disk ke `spawn_blocking`, melepas lock `ThumbnailCache` saat `curl` berjalan, mencegah unduhan ganda paralel untuk `youtube_id` yang sama, dan menjaga metadata lagu saat auto-migrasi ke penyimpanan utama.
- **Antarmuka PWA & Mobile**: Memperbaiki modal *Now Playing* (selector & kontrol transport), modal *Tambah Lagu ke Room*, selector CSS mobile untuk judul/aksi lagu, tombol Like/Unlike (Favorit), penghentian audio Room saat kembali ke Mode Solo, serta penyelarasan cache PWA ke `v3.3.0`.
