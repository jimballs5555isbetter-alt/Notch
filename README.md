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
- 12-hour clock and seconds preferences
- Native GNOME Extensions enable/disable switch
- Preferences organized into Display, Clock, and Layout sections
- Dark translucent styling with hover and pressed states
- No network access or account required

## Install

Clone the repository and run the installer:

    git clone https://github.com/jimballs5555isbetter-alt/Notch.git
    cd Notch
    bash install.sh

Log out and back in, then enable **Notch** in the GNOME Extensions app.

## Update

From the repository folder:

    git pull
    bash install.sh

Then log out and back in (or restart GNOME Shell where supported), and toggle Notch off and on.

## Uninstall

From the repository folder:

    bash uninstall.sh

Log out and back in if GNOME still lists the extension.

## Technical notes

- Media integration uses the desktop MPRIS D-Bus interface.
- Battery information is read from UPower when available.
- Settings are stored with GNOME GSettings.
- The extension is designed to work locally and does not make network requests.
- This project is community software and has not yet been tested across every GNOME Shell version listed in its metadata.
