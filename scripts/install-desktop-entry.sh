#!/usr/bin/env bash
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DESKTOP_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
DESKTOP_FILE="$DESKTOP_DIR/radins-app.desktop"

mkdir -p "$DESKTOP_DIR"

cat > "$DESKTOP_FILE" <<EOF
[Desktop Entry]
Type=Application
Name=Radin's App
Comment=All-in-one daily personal hub: Plans & Deadlines, Daily Diary, and Offline Music
Exec=bash -lc 'cd "$APP_DIR" && npm start'
Icon=$APP_DIR/assets/icon.png
Terminal=false
Categories=Utility;Office;Audio;
StartupWMClass=radins-app
EOF

chmod +x "$DESKTOP_FILE"

if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database "$DESKTOP_DIR" || true
fi

echo "Installed Ubuntu launcher entry at: $DESKTOP_FILE"
echo "You can now launch Radin's App from Ubuntu Applications or pin it to your Dock."
