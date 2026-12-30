# Changelog

Semua perubahan penting pada proyek **Senandung** dicatat di berkas ini.
Format mengacu pada prinsip [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/) dan penomoran versi SemVer.

## [3.5.3] - 2026-12-30

### Diperbaiki
- **Sinkronisasi lirik terlambat & bocor tag metadata LRC**: memprioritaskan lirik sinkron asli (`syllable` > `word` > `line`) di seluruh penyedia aktif sebelum fallback ke `estimated`/`plain`, menghapus tag metadata `[ti:]`/`[ar:]`/`[al:]`/`[by:]`/`[offset:]` (termasuk BOM UTF-8) agar tidak bocor menjadi baris pertama, memperbaiki tanda `[offset:]`, mencocokkan kandidat LRCLib/NetEase/KuGou berdasarkan kedekatan durasi, meng-upgrade otomatis sidecar `.lrc` lama yang hanya `estimated`, memakai durasi audio efektif dari UI, dan mengganti polling 90ms menjadi loop `requestAnimationFrame` 60fps yang hanya aktif saat lirik tampil & berputar.
- **Layar Mode Fokus & Panel Detail terpotong di ponsel**: memisahkan tampilan Fokus Musik (layar penuh `100dvh`) dan Panel Detail (`Lirik | Antrean | Info`) dengan bar pemicu penghubung di bagian bawah. Mengetuk tab atau menggeser ke atas membuka panel detail layar penuh lengkap dengan mini-header dan gestur geser turun/tombol tutup/`Escape`. Di Desktop dan Tablet tersedia tombol perluas panel detail.
- **Pengkategorian Beranda terpecah per lagu/channel**: menormalkan nama artis/band (case-insensitive, menghapus `Official`, `- Topic`, `VEVO`, `Channel`, `Records`, `TV`, dan menyaring label umum seperti `NAGASWARA`), menggabungkan variasi spasi (contoh `GuyonWaton Official` + `Guyon Waton` menjadi `Guyon Waton`), serta memfilter daftar lagu lewat banner kategori aktif dengan tombol `Putar Semua` dan `Semua Lagu`.
- **Antrean Live Room premature play**: menghapus pemanggilan `playTrackDirectly` lokal sebelum respons server saat memilih lagu di antrean Mode Fokus dalam Live Room.
- **Panduan tutorial menutupi tombol bawah di ponsel**: menghapus aturan center paksa pada layar `<420px`, menghitung ruang atas/bawah dengan `max-height` terkunci agar kartu tutorial selalu berada di atas kontrol bawah (`#player-bar` / tab bawah) dengan panah penunjuk arah (`#tour-card-arrow`).

### Ditambahkan
- **Kontrol sinkronisasi lirik per-lagu (`Paskan`)**: penyimpanan offset per lagu di `localStorage` (`senandung_lyrics_track_offsets_v1`, rentang `-15s` s/d `+15s`), tombol `-250ms`/`+250ms`, ketuk label offset untuk reset ke `0ms`, dan tombol 1-ketuk `Paskan` untuk menyejajarkan baris aktif/pilihan dengan detik audio saat ini.
- **Penyegaran visual Ekspresif Poster Konser**: palet ambien 2 warna dinamis dari sampul lagu (mengganti halo ungu default), sapuan ambien halus di Beranda, tipografi poster lebih tegas (`letter-spacing: -0.025em`), depth inner highlight halus, crop otomatis thumbnail YouTube 4:3 (`scale(1.36)` di dalam frame `overflow: hidden`), animasi spring pegas halus (menghormati `prefers-reduced-motion`), serta panduan interaktif 7 langkah lengkap.

## [3.5.2] - 2026-12-30

### Diperbaiki
- **Audio layar mati iPhone**: memakai elemen `<audio id="senandung-audio" preload="auto" playsinline webkit-playsinline>` langsung di DOM, menambahkan meta tag PWA iOS (`apple-mobile-web-app-*`), mengonversi URL sampul Media Session menjadi absolut, serta memperbarui `navigator.mediaSession.setPositionState()` secara berkala.
- **Room keluar otomatis saat layar terkunci**: menghapus pemanggilan `leaveLiveRoomToSolo(true)` pada `pagehide`, `beforeunload`, dan `visibilitychange`. Room aktif kini disimpan di `localStorage` (`senandung_active_room_v1`) dan otomatis bergabung ulang saat koneksi WebSocket pulih.
- **Audio patah-patah (berhenti-mulai)**: menaikkan `STREAM_CHUNK_SIZE` dari 8 KB ke 64 KB dengan header `Cache-Control: private, max-age=3600`, menghentikan pemutaran lokal prematur saat memilih lagu di dalam Room, menambahkan listener `waiting`/`stalled`/`canplay`/`playing`, dan mengganti hard-seek 0.4 detik menjadi koreksi halus `playbackRate` (`0.985` sampai `1.015`).
- **Sinkronisasi multi-perangkat Live Room**: menaikkan `JITTER_BUFFER_MS` dari 100 ms menjadi 350 ms, menambahkan kalkulasi SNTP berbasis RTT terendah (median 3 sampel terbaik dari 8 sampel) dengan re-ping berkala tiap 15 detik, menyertakan `server_now_ms` pada snapshot Room, deduplikasi perangkat berdasarkan `client_id` dan `device_name`, serta melewati reload/seek bila lagu yang sama sedang diputar dalam selisih `< 1.8` detik.
- **Ukuran kartu album tidak seragam**: mengunci lebar `.ox-shelf-card` menjadi `180px` di desktop dan `154px` di ponsel (`min-width: 0; overflow: hidden;`) beserta `min-width: 0; width: 100%` pada `.ox-shelf-cover`, `.ox-shelf-sub`, dan `.ox-poster-card` agar nama channel panjang terpotong rapi dengan elipsis.
- **Validasi batch & tab**: menutup bilah `Pilih Banyak` otomatis saat berpindah keluar dari tab Beranda.

### Ditambahkan
- **Tambah playlist massal di Mode Solo**: 3 alur cepat yaitu modal pemilih multi-playlist dari tombol `+ Playlist` (lengkap dengan buat playlist baru), mode `Pilih Banyak` dengan checkbox dan bilah aksi mengambang di Beranda, serta modal `+ Tambah Banyak` dengan pencarian langsung di tab Playlist.
- **Sistem Akun (Username + PIN 6 digit) & Mode Guest lokal**: modul backend `src/core/auth.rs`, 5 tree Sled baru (`accounts_v1`, `sessions_v1`, `user_playlists_v1`, `user_history_v1`, `auth_settings_v1`), endpoint `/api/v1/auth/*`, `/api/v1/me/playlists*`, `/api/v1/me/history`, dan `/api/v1/admin/registration`. Mode Guest menjadi default dan menyimpan data di browser lokal saja; akun pertama otomatis mengimpor playlist lama server (`custom_playlists_v3`); Admin dapat mengunci/membuka pendaftaran baru dari Panel Admin.
- **Uninstaller per versi & Changelog**: menambahkan `CHANGELOG.md`, flag `--version` pada `scripts/uninstall.sh`, pemasangan `senandung-uninstall` oleh `scripts/install.sh`, serta unggahan aset `uninstall.sh` dan `uninstall-senandung-vX.Y.Z.sh` di GitHub Releases mulai `v3.5.2` ke atas (rilis lama dibiarkan apa adanya).

## [3.5.1] - 2026-12-24

### Diperbaiki
- Mengubah urutan sumber lirik online default menjadi `YouTube Music` #1 (mencoba timed lyrics `ANDROID_MUSIC` lalu fallback `WEB_REMIX`), menyaring file `.lrc` rusak, serta menambahkan opsi huruf besar kata aktif.
- Menambahkan animasi geser naik/turun Mode Fokus.
- Memindahkan Sleep Timer ke Player Bar bawah (serta ikon bulan ringkas di Mode Fokus ponsel).
- Menyembunyikan tombol Admin bagi pengguna biasa (dibuka lewat ketuk logo Senandung 5x dalam 3 detik atau `?admin=1` / `#admin`).
- Menambahkan auto-unduh lirik untuk unduhan YouTube baru serta backfill background (maksimal 2 percobaan per lagu).
- Memperlebar tata letak Pengaturan penuh 2 kolom di desktop dan menambahkan indikator geser pada navigasi bawah ponsel.

## [3.5.0] - 2026-12-24

### Ditambahkan
- Unduhan YouTube tangguh dengan fallback 4 opsi x 3 percobaan, deteksi JS runtime, dan dukungan cookies opsional.
- Proxy lirik sinkron 9 sumber (`src/server/lyrics.rs`), romanisasi, terjemahan, dan cache Sled.
- Animasi sentuh antarmuka, latar ambient dinamis Mode Fokus, 4 mode tampilan (Otomatis, Desktop, Tablet, Ponsel dengan Auto-Tablet lanskap).
- Popup "Apa yang Baru" dan Hybrid Smart Tour otomatis (`APP_RELEASE_GUIDE`) beserta aturan wajib AI.

### Diperbaiki
- 29 perbaikan bug backend dan frontend (penanganan `RecvError::Lagged`, debounce `track_ended`, validasi nama playlist, `AbortController` pencarian, isolasi unduhan antar perangkat, aksesibilitas `#progress-rail`, dan layout tablet/mobile).

## [3.4.0] - 2026-12-13

### Diperbaiki & Diubah
- Pembaruan antarmuka sistem desain Onyx (tema gelap default dan mode terang WCAG AA), logo baru, navigasi 5 tab berbahasa Indonesia, layout responsif 3-state, Beranda editorial, dan tab Pengaturan lengkap.

## [3.3.0] - 2026-12-10

### Ditambahkan
- Rilis Native Linux mandiri (system service systemd & non-root `--user`), parser `.env`, flag `--check`/`--reset-admin`/`--version`, `scripts/install.sh`, dan `scripts/uninstall.sh`.
- Keamanan Admin PIN (salted SHA-256 + rate limiter) dan pertanyaan keamanan untuk pemulihan lupa PIN.

### Diperbaiki
- Isolasi Mode Solo dari siaran Room, dukungan HTTP Range penuh (`206`/`416`) tanpa kompresi pada stream audio, pemindaian disk non-blocking, dan perbaikan modal Now Playing / Tambah Lagu ke Room.
