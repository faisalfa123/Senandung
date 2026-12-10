# Release Notes - Senandung v3.3.0 (Native Linux Edition)

**Tanggal Rilis:** 10 Desember 2026
**Status:** Native Linux Release (`v3.3.0`)

## Ringkasan Perubahan (v3.3.0)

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
