#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# SENANDUNG v3.5.3 (Rust) - Native Linux Installer (System & User Mode)
# Targets: STB / SBC (DietPi, Armbian ARM64/ARMv7) & Server/Desktop Linux (x86_64)
# ==============================================================================

REPO="faisalfa123/Senandung"
USER_MODE=0
FORCE_BUILD=0
VERSION=""
HOST="${HOST:-0.0.0.0}"
PORT="${PORT:-8989}"
DATA_DIR="${DATA_DIR:-}"
CACHE_DIR="${CACHE_DIR:-}"
LOG_DIR="${LOG_DIR:-}"
MUSIC_DIR="${SENANDUNG_MUSIC_DIR:-}"

run_priv() {
  if [ "$(id -u)" -eq 0 ]; then
    "$@"
  elif command -v sudo >/dev/null 2>&1; then
    sudo "$@"
  else
    echo "ERROR: Akses root diperlukan. Jalankan sebagai root, gunakan sudo, atau tambahkan flag --user."
    exit 1
  fi
}

print_usage() {
  cat <<'EOF'
Senandung Native Linux Installer (v3.5.3)

Penggunaan:
  ./scripts/install.sh [OPSI]

Opsi:
  --user              Install non-root ke direktori user (~/.local/bin & systemd --user)
  --build             Kompilasi langsung dari source Rust lokal (cargo build --release)
  --version <TAG>     Versi rilis GitHub yang diunduh (default: rilis terbaru atau build lokal)
  --host <IP>         Alamat IP bind server (default: 0.0.0.0)
  --port <PORT>       Port HTTP & WebSocket (default: 8989)
  --music-dir <DIR>   Folder utama penyimpanan musik
  --data-dir <DIR>    Folder database Sled state.db
  -h, --help          Tampilkan bantuan ini
EOF
}

while [ $# -gt 0 ]; do
  case "$1" in
    --user)
      USER_MODE=1
      ;;
    --build)
      FORCE_BUILD=1
      ;;
    --version)
      shift
      VERSION="${1:-}"
      ;;
    --host)
      shift
      HOST="${1:-0.0.0.0}"
      ;;
    --port)
      shift
      PORT="${1:-8989}"
      ;;
    --music-dir)
      shift
      MUSIC_DIR="${1:-}"
      ;;
    --data-dir)
      shift
      DATA_DIR="${1:-}"
      ;;
    -h|--help)
      print_usage
      exit 0
      ;;
    *)
      echo "Opsi tidak dikenal: $1"
      print_usage
      exit 1
      ;;
  esac
  shift
done

echo "Memulai instalasi Senandung Native Linux..."

# 1. Deteksi arsitektur CPU
ARCH=$(uname -m)
case "$ARCH" in
  aarch64|arm64)
    ASSET_NAME="senandung-linux-arm64"
    ;;
  armv7l|armv7)
    ASSET_NAME="senandung-linux-armv7l"
    ;;
  x86_64|amd64)
    ASSET_NAME="senandung-linux-x86_64"
    ;;
  *)
    echo "ERROR: Arsitektur tidak didukung: $ARCH"
    exit 1
    ;;
esac
echo "[1/6] Arsitektur terdeteksi: ${ARCH} (${ASSET_NAME})"

# 1b. Deteksi D-Bus user session untuk --user (atau fallback ke System Service jika root tanpa user bus)
if [ "$USER_MODE" -eq 1 ]; then
  UID_NUM=$(id -u)
  if [ -z "${XDG_RUNTIME_DIR:-}" ] && [ -d "/run/user/${UID_NUM}" ]; then
    export XDG_RUNTIME_DIR="/run/user/${UID_NUM}"
  fi
  if [ -z "${DBUS_SESSION_BUS_ADDRESS:-}" ] && [ -n "${XDG_RUNTIME_DIR:-}" ] && [ -S "${XDG_RUNTIME_DIR}/bus" ]; then
    export DBUS_SESSION_BUS_ADDRESS="unix:path=${XDG_RUNTIME_DIR}/bus"
  fi
  if [ "$UID_NUM" -eq 0 ] && command -v systemctl >/dev/null 2>&1; then
    if ! systemctl --user status >/dev/null 2>&1; then
      echo "  [INFO] Mode --user dijalankan sebagai root tanpa user D-Bus session."
      echo "  [INFO] Otomatis beralih ke System Service (/etc/systemd/system/senandung.service)."
      USER_MODE=0
    fi
  fi
fi

# 2. Tentukan path berdasarkan mode System vs User
if [ "$USER_MODE" -eq 1 ]; then
  BIN_DEST="${HOME}/.local/bin/senandung"
  ENV_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/senandung"
  ENV_FILE="${ENV_DIR}/config.env"
  DATA_DIR="${DATA_DIR:-${XDG_DATA_HOME:-$HOME/.local/share}/senandung}"
  CACHE_DIR="${CACHE_DIR:-${XDG_CACHE_HOME:-$HOME/.cache}/senandung}"
  LOG_DIR="${LOG_DIR:-${DATA_DIR}/logs}"
  if [ -z "$MUSIC_DIR" ]; then
    if [ -d "${HOME}/Music" ]; then
      MUSIC_DIR="${HOME}/Music/senandung"
    else
      MUSIC_DIR="${DATA_DIR}/tracks"
    fi
  fi
  SYSTEMD_UNIT_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
  UNIT_FILE="${SYSTEMD_UNIT_DIR}/senandung.service"
else
  BIN_DEST="/usr/local/bin/senandung"
  ENV_DIR="/etc/senandung"
  ENV_FILE="${ENV_DIR}/senandung.env"
  DATA_DIR="${DATA_DIR:-/var/lib/senandung}"
  CACHE_DIR="${CACHE_DIR:-/var/cache/senandung}"
  LOG_DIR="${LOG_DIR:-/var/log/senandung}"
  if [ -z "$MUSIC_DIR" ]; then
    if [ -d "/mnt/hdd1" ]; then
      MUSIC_DIR="/mnt/hdd1/senandung"
    else
      MUSIC_DIR="${DATA_DIR}/tracks"
    fi
  fi
  SYSTEMD_UNIT_DIR="/etc/systemd/system"
  UNIT_FILE="${SYSTEMD_UNIT_DIR}/senandung.service"
fi

# 3. Cek dependensi runtime Linux (curl, ffmpeg, yt-dlp)
echo "[2/6] Memeriksa dependensi sistem (curl, ffmpeg, yt-dlp)..."
MISSING_PKGS=()
for cmd in curl ffmpeg; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    MISSING_PKGS+=("$cmd")
  fi
done
if ! command -v yt-dlp >/dev/null 2>&1; then
  MISSING_PKGS+=("yt-dlp")
fi

if [ "${#MISSING_PKGS[@]}" -gt 0 ]; then
  echo "PERINGATAN: Dependensi belum terpasang: ${MISSING_PKGS[*]}"
  echo "  Fitur pencarian/unduhan YouTube membutuhkan yt-dlp dan ffmpeg."
  if [ "$USER_MODE" -eq 0 ] && command -v apt-get >/dev/null 2>&1; then
    if [ -t 0 ]; then
      printf "Pasang paket yang kurang lewat apt-get sekarang? (y/n) [n]: "
      read -r ans || ans="n"
      if [ "$ans" = "y" ] || [ "$ans" = "Y" ]; then
        run_priv apt-get update && run_priv apt-get install -y "${MISSING_PKGS[@]}" || true
      fi
    else
      echo "  Jalankan: sudo apt-get update && sudo apt-get install -y ${MISSING_PKGS[*]}"
    fi
  else
    echo "  Pasang secara manual melalui package manager distro Anda (apt / pacman / dnf / pipx)."
  fi
else
  echo "  Semua dependensi utama (curl, ffmpeg, yt-dlp) tersedia."
fi

# Cek JS runtime opsional (disarankan yt-dlp 2026 untuk tantangan YouTube)
if ! command -v deno >/dev/null 2>&1 && ! command -v node >/dev/null 2>&1 && ! command -v qjs >/dev/null 2>&1 && ! command -v bun >/dev/null 2>&1; then
  echo "  [INFO] JS runtime (deno/node/qjs) belum terpasang. Disarankan memasang deno agar yt-dlp dapat mengunduh semua format YouTube."
fi

# 4. Siapkan binary (compile lokal atau download dari GitHub Releases)
echo "[3/6] Menyiapkan binary Senandung..."
TMP_BIN=""
TMP_UNINSTALL=""
cleanup_tmp() {
  if [ -n "$TMP_BIN" ] && [ -f "$TMP_BIN" ]; then
    rm -f "$TMP_BIN"
  fi
  if [ -n "$TMP_UNINSTALL" ] && [ -f "$TMP_UNINSTALL" ]; then
    rm -f "$TMP_UNINSTALL"
  fi
}
trap cleanup_tmp EXIT

if [ "$FORCE_BUILD" -eq 1 ]; then
  if ! command -v cargo >/dev/null 2>&1; then
    echo "ERROR: cargo tidak ditemukan untuk kompilasi dari source."
    exit 1
  fi
  cargo build --release
  SOURCE_BIN="target/release/senandung"
elif [ -f "Cargo.toml" ] && command -v cargo >/dev/null 2>&1 && [ -z "$VERSION" ]; then
  if [ -f "target/release/senandung" ]; then
    SOURCE_BIN="target/release/senandung"
    echo "  Menggunakan binary lokal target/release/senandung."
  else
    echo "  Toolchain Rust terdeteksi di direktori repo. Mengompilasi release binary..."
    cargo build --release
    SOURCE_BIN="target/release/senandung"
  fi
else
  if [ -z "$VERSION" ]; then
    if command -v curl >/dev/null 2>&1; then
      VERSION=$(curl -fsSL "https://api.github.com/repos/${REPO}/releases/latest" 2>/dev/null | sed -n 's/.*"tag_name": *"\([^"]*\)".*/\1/p' | head -n1 || true)
    fi
    if [ -z "$VERSION" ]; then
      VERSION="v3.5.3"
    fi
  fi
  RELEASE_URL="https://github.com/${REPO}/releases/download/${VERSION}/${ASSET_NAME}"
  TMP_BIN=$(mktemp /tmp/senandung.XXXXXX)
  echo "  Mengunduh binary dari ${RELEASE_URL}..."
  if command -v curl >/dev/null 2>&1; then
    curl -fL --retry 2 -o "$TMP_BIN" "$RELEASE_URL"
  elif command -v wget >/dev/null 2>&1; then
    wget -qO "$TMP_BIN" "$RELEASE_URL"
  else
    echo "ERROR: curl atau wget diperlukan untuk mengunduh binary."
    exit 1
  fi
  SOURCE_BIN="$TMP_BIN"
fi

# 5. Hentikan proses/service Senandung lama agar binary tidak 'Text file busy' & port bebas
echo "[4/6] Memasang binary dan direktori penyimpanan..."
if command -v systemctl >/dev/null 2>&1; then
  if [ "$USER_MODE" -eq 1 ]; then
    systemctl --user stop senandung.service 2>/dev/null || true
  else
    run_priv systemctl stop senandung.service 2>/dev/null || true
  fi
fi
if [ "$USER_MODE" -eq 1 ]; then
  pkill -x senandung 2>/dev/null || true
else
  run_priv pkill -x senandung 2>/dev/null || true
fi
sleep 0.5

UNINSTALL_DEST="$(dirname "$BIN_DEST")/senandung-uninstall"
SOURCE_UNINSTALL=""
if [ -f "scripts/uninstall.sh" ]; then
  SOURCE_UNINSTALL="scripts/uninstall.sh"
else
  TMP_UNINSTALL=$(mktemp /tmp/senandung-uninstall.XXXXXX)
  UNINSTALL_TAG="${VERSION:-v3.5.3}"
  if command -v curl >/dev/null 2>&1; then
    if curl -fsSL --retry 2 -o "$TMP_UNINSTALL" "https://github.com/${REPO}/releases/download/${UNINSTALL_TAG}/uninstall.sh" 2>/dev/null ||        curl -fsSL --retry 2 -o "$TMP_UNINSTALL" "https://raw.githubusercontent.com/${REPO}/main/scripts/uninstall.sh" 2>/dev/null; then
      SOURCE_UNINSTALL="$TMP_UNINSTALL"
    fi
  elif command -v wget >/dev/null 2>&1; then
    if wget -qO "$TMP_UNINSTALL" "https://github.com/${REPO}/releases/download/${UNINSTALL_TAG}/uninstall.sh" 2>/dev/null ||        wget -qO "$TMP_UNINSTALL" "https://raw.githubusercontent.com/${REPO}/main/scripts/uninstall.sh" 2>/dev/null; then
      SOURCE_UNINSTALL="$TMP_UNINSTALL"
    fi
  fi
fi

if [ "$USER_MODE" -eq 1 ]; then
  mkdir -p "$(dirname "$BIN_DEST")" "$ENV_DIR" "$DATA_DIR/tracks" "$CACHE_DIR/thumbnails" "$LOG_DIR" "$MUSIC_DIR" "$SYSTEMD_UNIT_DIR"
  cp "$SOURCE_BIN" "$BIN_DEST"
  chmod +x "$BIN_DEST"
  if [ -n "$SOURCE_UNINSTALL" ]; then
    cp "$SOURCE_UNINSTALL" "$UNINSTALL_DEST"
    chmod +x "$UNINSTALL_DEST"
  fi
else
  run_priv cp "$SOURCE_BIN" "$BIN_DEST"
  run_priv chmod +x "$BIN_DEST"
  if [ -n "$SOURCE_UNINSTALL" ]; then
    run_priv cp "$SOURCE_UNINSTALL" "$UNINSTALL_DEST"
    run_priv chmod +x "$UNINSTALL_DEST"
  fi
  if ! id -u senandung >/dev/null 2>&1; then
    echo "  Membuat system user 'senandung'..."
    run_priv useradd --system --no-create-home --shell /usr/sbin/nologin senandung || true
  fi
  run_priv mkdir -p "$ENV_DIR" "$DATA_DIR/tracks" "$CACHE_DIR/thumbnails" "$LOG_DIR" "$MUSIC_DIR"
  run_priv chown -R senandung:senandung "$DATA_DIR" "$CACHE_DIR" "$LOG_DIR" 2>/dev/null || true
  run_priv chown -R senandung:senandung "$MUSIC_DIR" 2>/dev/null || true
fi

write_env_template() {
  cat <<EOF
# Konfigurasi Native Linux Senandung v3.5.3
HOST=${HOST}
PORT=${PORT}
DATA_DIR=${DATA_DIR}
SENANDUNG_MUSIC_DIR=${MUSIC_DIR}
SENANDUNG_FALLBACK_MUSIC_DIR=${DATA_DIR}/tracks
CACHE_DIR=${CACHE_DIR}
SENANDUNG_LOG_DIR=${LOG_DIR}
SENANDUNG_THUMB_CACHE_MB=20
RUST_LOG=warn
# Opsional: seed Admin PIN awal jika belum pernah diatur di database
# SENANDUNG_ADMIN_PIN=
# Opsional: file cookies Netscape untuk yt-dlp jika IP server dibatasi YouTube
# SENANDUNG_COOKIES_FILE=/etc/senandung/cookies.txt
# Opsional: API key Better Lyrics (jika punya)
# SENANDUNG_BETTER_LYRICS_API_KEY=
EOF
}

if [ "$USER_MODE" -eq 1 ]; then
  if [ ! -f "$ENV_FILE" ]; then
    write_env_template > "$ENV_FILE"
    chmod 600 "$ENV_FILE"
  else
    echo "  File konfigurasi $ENV_FILE sudah ada, mempertahankan pengaturan lama."
  fi
else
  if [ ! -f "$ENV_FILE" ]; then
    write_env_template | run_priv tee "$ENV_FILE" >/dev/null
    run_priv chmod 640 "$ENV_FILE"
    run_priv chown root:senandung "$ENV_FILE" 2>/dev/null || true
  else
    echo "  File konfigurasi $ENV_FILE sudah ada, mempertahankan pengaturan lama."
  fi
fi

# 6. Konfigurasi systemd unit (memori aman agar child process yt-dlp & ffmpeg tidak OOM)
echo "[5/6] Mengonfigurasi systemd service (${UNIT_FILE})..."
if [ "$USER_MODE" -eq 1 ]; then
  cat <<EOF > "$UNIT_FILE"
[Unit]
Description=Senandung Music Server (Native Linux User Service)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
EnvironmentFile=${ENV_FILE}
ExecStart=${BIN_DEST} --env-file ${ENV_FILE}
Restart=on-failure
RestartSec=5
MemoryHigh=128M
MemoryMax=512M
CPUQuota=80%

[Install]
WantedBy=default.target
EOF
  if command -v systemctl >/dev/null 2>&1; then
    systemctl --user daemon-reload || true
    systemctl --user enable --now senandung.service || true
  fi
else
  run_priv tee "$UNIT_FILE" >/dev/null <<EOF
[Unit]
Description=Senandung Music Server (Native Linux v3.5.3)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=senandung
Group=senandung
EnvironmentFile=${ENV_FILE}
ExecStart=${BIN_DEST} --env-file ${ENV_FILE}
Restart=on-failure
RestartSec=5
Nice=0
IOSchedulingClass=best-effort
LimitNOFILE=65536
MemoryHigh=128M
MemoryMax=512M
CPUQuota=80%

[Install]
WantedBy=multi-user.target
EOF
  if command -v systemctl >/dev/null 2>&1; then
    run_priv systemctl daemon-reload
    run_priv systemctl enable senandung.service
    run_priv systemctl restart senandung.service
  fi
fi

# 7. Ringkasan akhir
echo "[6/6] Verifikasi instalasi..."
"$BIN_DEST" --version || true

LOCAL_IP=$(hostname -I 2>/dev/null | awk '{print $1}' || true)
if [ -z "${LOCAL_IP:-}" ]; then
  LOCAL_IP="127.0.0.1"
fi
TAILSCALE_IP=$(tailscale ip -4 2>/dev/null || true)

echo ""
echo "=========================================================="
echo "Instalasi Senandung Native Linux selesai!"
echo "Mode             : $([ "$USER_MODE" -eq 1 ] && echo 'User Service (--user)' || echo 'System Service (systemd)')"
echo "Akses Lokal      : http://${LOCAL_IP}:${PORT}"
if [ -n "${TAILSCALE_IP:-}" ]; then
  echo "Akses Tailscale  : http://${TAILSCALE_IP}:${PORT}"
fi
echo "File Konfigurasi : ${ENV_FILE}"
echo "Database Sled    : ${DATA_DIR}/state.db"
echo "Folder Musik     : ${MUSIC_DIR}"
echo "Cek Diagnostik   : ${BIN_DEST} --check --env-file ${ENV_FILE}"
echo "Uninstaller      : ${UNINSTALL_DEST}$([ "$USER_MODE" -eq 1 ] && echo ' --user' || echo '')"
echo "=========================================================="
