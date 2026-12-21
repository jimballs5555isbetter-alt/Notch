# Notch

A compact, dark glass-style GNOME top-bar notch for GNOME Shell 45 and newer.

## Features

- Live 24-hour clock and date
- MPRIS media title and artist
- Previous, play/pause, and next controls
- Preferences for clock, date, media controls, and compact mode
- Native GNOME Extensions on/off switch
- Dark translucent styling

## Install from source

Clone this repository, then run these commands from its directory:

    mkdir -p ~/.local/share/gnome-shell/extensions/notch@jimballs5555isbetter-alt
    cp metadata.json extension.js prefs.js stylesheet.css ~/.local/share/gnome-shell/extensions/notch@jimballs5555isbetter-alt/
    mkdir -p ~/.local/share/gnome-shell/extensions/notch@jimballs5555isbetter-alt/schemas
    cp schemas/org.gnome.shell.extensions.notch.gschema.xml ~/.local/share/gnome-shell/extensions/notch@jimballs5555isbetter-alt/schemas/
    glib-compile-schemas ~/.local/share/gnome-shell/extensions/notch@jimballs5555isbetter-alt/schemas/

Log out and back in, open Extensions, and enable Notch. Open its preferences to configure the display.

Media controls use the MPRIS interface exposed by compatible desktop media players.
