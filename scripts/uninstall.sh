#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# SENANDUNG v3.5.2 - Native Linux Uninstaller (System & User Mode)
# ==============================================================================

SENANDUNG_VERSION="3.5.2"
USER_MODE=0
PURGE=0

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
  cat <<EOF
Senandung Native Linux Uninstaller (v${SENANDUNG_VERSION})

Penggunaan:
  ./scripts/uninstall.sh [OPSI]

Opsi:
  --user        Hapus instalasi mode non-root (~/.local/bin & systemd --user)
  --purge       Hapus juga database state.db, cache, log, dan file .env (koleksi musik TIDAK dihapus)
  -V, --version Tampilkan versi skrip uninstaller
  -h, --help    Tampilkan bantuan ini
EOF
}

while [ $# -gt 0 ]; do
  case "$1" in
    --user)
      USER_MODE=1
      ;;
    --purge)
      PURGE=1
      ;;
    -V|--version)
      echo "senandung-uninstall ${SENANDUNG_VERSION}"
      exit 0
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

if [ "$USER_MODE" -eq 1 ]; then
  BIN_DEST="${HOME}/.local/bin/senandung"
  UNINSTALL_DEST="${HOME}/.local/bin/senandung-uninstall"
  ENV_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/senandung"
  DATA_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/senandung"
  CACHE_DIR="${XDG_CACHE_HOME:-$HOME/.cache}/senandung"
  UNIT_FILE="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user/senandung.service"

  echo "Menghentikan dan menghapus Senandung v${SENANDUNG_VERSION} (User Mode)..."
  if command -v systemctl >/dev/null 2>&1; then
    systemctl --user disable --now senandung.service 2>/dev/null || true
    rm -f "$UNIT_FILE"
    systemctl --user daemon-reload 2>/dev/null || true
  else
    rm -f "$UNIT_FILE"
  fi
  pkill -u "$(id -u)" -x senandung 2>/dev/null || true
  rm -f "$BIN_DEST" "$UNINSTALL_DEST"

  if [ "$PURGE" -eq 1 ]; then
    echo "Menghapus konfigurasi, cache, dan database (koleksi musik di ~/Music tetap dipertahankan)..."
    rm -rf "$ENV_DIR" "$CACHE_DIR" "${DATA_DIR}/state.db" "${DATA_DIR}/logs"
  fi
else
  BIN_DEST="/usr/local/bin/senandung"
  UNINSTALL_DEST="/usr/local/bin/senandung-uninstall"
  ENV_DIR="/etc/senandung"
  DATA_DIR="/var/lib/senandung"
  CACHE_DIR="/var/cache/senandung"
  LOG_DIR="/var/log/senandung"
  UNIT_FILE="/etc/systemd/system/senandung.service"

  echo "Menghentikan dan menghapus Senandung v${SENANDUNG_VERSION} (System Mode)..."
  if command -v systemctl >/dev/null 2>&1; then
    run_priv systemctl disable --now senandung.service 2>/dev/null || true
    run_priv rm -f "$UNIT_FILE"
    run_priv systemctl daemon-reload 2>/dev/null || true
  else
    run_priv rm -f "$UNIT_FILE"
  fi
  run_priv pkill -x senandung 2>/dev/null || true
  run_priv rm -f "$BIN_DEST" "$UNINSTALL_DEST"

  if [ "$PURGE" -eq 1 ]; then
    echo "Menghapus konfigurasi, cache, log, dan database (file musik tidak dihapus)..."
    run_priv rm -rf "$ENV_DIR" "$CACHE_DIR" "$LOG_DIR" "${DATA_DIR}/state.db"
  fi
fi

echo "Senandung v${SENANDUNG_VERSION} berhasil dihapus."
