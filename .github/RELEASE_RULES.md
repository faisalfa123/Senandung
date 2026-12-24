# Aturan Rilis & Pembaruan Senandung (Release & Update Rules)

Setiap kali merilis versi baru (Canary / Nightly Dev / Beta Candidate / Stable), ikuti langkah wajib berikut agar aplikasi Senandung dan GitHub Releases selalu sinkron dan terbaca oleh sistem auto-update:

1. **Sinkronisasi Versi di Semua File**:
   - `Cargo.toml` -> `version = "<X.Y.Z>"` (contoh saat ini: `3.5.1`)
   - `web/index.html` -> query string `style.css?v=<X.Y.Z>`, `app.js?v=<X.Y.Z>`, badge versi topbar/sidebar/pengaturan
   - `web/sw.js` -> komentar versi header cleanup
   - `web/app.js` -> header versi & objek `APP_RELEASE_GUIDE`
   - `scripts/install.sh` -> default/komentar versi
   - `RELEASE_NOTES.md`, `PROJECT_MAP.md`, `README.md` -> catat changelog lengkap dengan tanggal rilis dan status rilis
2. **Wajib Perbarui Popup "Apa yang Baru" & Tutorial (`APP_RELEASE_GUIDE`)**:
   - **First-run / Major (`X.0.0`)**: wajib memperbarui `changes` dan seluruh langkah `fullTourSteps` (tutorial penuh wajib dijalankan saat update besar).
   - **Minor (`x.Y.0`)**: wajib mengisi `changes`, menambahkan langkah interaktif fitur baru beserta cara pakainya di `minorTourSteps`, dan turut memasukkan fitur baru tersebut ke `fullTourSteps`.
   - Pastikan semua selector CSS di `minorTourSteps` dan `fullTourSteps` valid terhadap DOM `web/index.html` serta tidak mengganggu mode layar kecil (fallback centered-card).
3. **Verifikasi Build & Test**:
   - Jalankan `node --check web/app.js`, `cargo test`, dan `cargo build --release` (pastikan binary release `< 15 MB` dan `0 failed`).
4. **Commit, Tag, & Push**:
   - Commit perubahan dengan format `release: v<X.Y.Z> (<Channel>)`
   - Buat annotated tag: `git tag -a v<X.Y.Z> -m "Senandung v<X.Y.Z>"`
   - Push ke GitHub: `git push origin main --tags`
5. **Publikasikan GitHub Release**:
   - Jalankan `gh release create v<X.Y.Z> --title "Senandung v<X.Y.Z>" --notes-file RELEASE_NOTES.md` (tambahkan `--prerelease` untuk Nightly/Beta jika belum siap jadi `Latest`).
   - Pastikan `.github/workflows/build.yml` tidak meng-hardcode `tag_name` versi lama; gunakan `${{ startsWith(github.ref, 'refs/tags/v') && github.ref_name || 'v3.5.1' }}` agar asset binary (`senandung-linux-arm64`, `checksums.txt`, dll.) otomatis terunggah ke rilis terbaru.
