#!/usr/bin/env bash
set -euo pipefail

UUID="notch@jimballs5555isbetter-alt"
DEST="${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell/extensions/$UUID"

if command -v gnome-extensions >/dev/null 2>&1; then
    gnome-extensions disable "$UUID" >/dev/null 2>&1 || true
fi

if [[ -d "$DEST" ]]; then
    rm -rf -- "$DEST"
    echo "Removed Notch from $DEST"
else
    echo "Notch is not installed in $DEST"
fi

echo "Log out and back in if GNOME still shows the extension."
