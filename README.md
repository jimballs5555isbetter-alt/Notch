# Notch

A customizable, dark glass-style GNOME top-bar hub for GNOME Shell 45 and newer.

## Features

### At a glance
- Live clock with optional seconds
- 12-hour or 24-hour time
- Date display
- Laptop battery percentage and charging indicator
- MPRIS media title, artist, playback state, and controls

### Controls and customization
- Previous, play/pause, and next media controls
- Independent switches for clock, date, media, and battery modules
- Compact mode
- Native GNOME Extensions enable/disable switch
- Preferences organized into Display, Clock, and Layout sections
- Dark translucent styling with hover and pressed states

## Install from source

Clone this repository, then run these commands from its directory:

    mkdir -p ~/.local/share/gnome-shell/extensions/notch@jimballs5555isbetter-alt
    cp metadata.json extension.js prefs.js stylesheet.css ~/.local/share/gnome-shell/extensions/notch@jimballs5555isbetter-alt/
    mkdir -p ~/.local/share/gnome-shell/extensions/notch@jimballs5555isbetter-alt/schemas
    cp schemas/org.gnome.shell.extensions.notch.gschema.xml ~/.local/share/gnome-shell/extensions/notch@jimballs5555isbetter-alt/schemas/
    glib-compile-schemas ~/.local/share/gnome-shell/extensions/notch@jimballs5555isbetter-alt/schemas/

Log out and back in, open Extensions, and enable Notch. Open its preferences to configure the modules.

Media controls use MPRIS. Battery information is read from UPower when available. Notch does not need network access.
