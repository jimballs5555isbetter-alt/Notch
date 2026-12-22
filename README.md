# Liquid Glass for GNOME

A configurable glass-inspired GNOME Shell theme extension.

## Features
- Frosted translucent styling for the top panel, menus, Quick Settings, calendar, notifications and overview elements.
- Three glass intensity levels.
- Neutral, red, blue and violet accent options.
- Enable/disable switch and preferences window.
- Targets GNOME Shell 51 (and declares support for 45–51; compatibility outside GNOME 51 should be tested).

## Install
1. Download or clone this repository.
2. Copy the repository folder to `~/.local/share/gnome-shell/extensions/liquid-glass@jimballs5555isbetter-alt`.
3. Compile the schema:
   `glib-compile-schemas ~/.local/share/gnome-shell/extensions/liquid-glass@jimballs5555isbetter-alt/schemas`
4. Enable it:
   `gnome-extensions enable liquid-glass@jimballs5555isbetter-alt`

On Wayland, log out and back in if GNOME Shell does not load the extension immediately. Open its preferences with:
`gnome-extensions prefs liquid-glass@jimballs5555isbetter-alt`

## Notes
GNOME Shell extensions can style Shell-owned surfaces. They cannot reliably make arbitrary third-party application windows transparent. Blur strength also depends on the compositor, GNOME version and other extensions such as Blur my Shell.

This is an independent community extension and is not affiliated with GNOME or Apple.
