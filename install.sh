#!/usr/bin/env bash
set -euo pipefail

UUID="notch@jimballs5555isbetter-alt"
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
DEST="${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell/extensions/$UUID"

if ! command -v glib-compile-schemas >/dev/null 2>&1; then
    echo "Missing glib-compile-schemas. Install the GLib development tools for your distribution."
    exit 1
fi

install -d "$DEST/schemas"
install -d "$DEST/pets"
install -m 644 "$ROOT/metadata.json" "$ROOT/extension.js" "$ROOT/prefs.js" "$ROOT/stylesheet.css" "$DEST/"
install -m 644 "$ROOT/schemas/org.gnome.shell.extensions.notch.gschema.xml" "$DEST/schemas/"
install -m 644 "$ROOT"/pets/*.svg "$DEST/pets/"
glib-compile-schemas "$DEST/schemas"

echo
echo "Notch has been installed to:"
echo "  $DEST"
echo
echo "Log out and back in, then enable Notch in the Extensions app."
echo "If the extension is already enabled, disable and re-enable it after logging back in."
