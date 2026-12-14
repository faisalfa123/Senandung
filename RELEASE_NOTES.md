# Release Notes - Senandung v3.4.0 (Onyx UI Edition)

**Tanggal Rilis:** 13 Desember 2026
**Status:** Native Linux Release (`v3.4.0`)

## Ringkasan Perubahan (v3.4.0)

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
