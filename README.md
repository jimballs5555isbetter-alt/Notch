# Notch v3

An interactive glass-style GNOME top-bar hub for GNOME Shell 45+.

## Features

- Live clock, date, 12/24-hour format, and optional seconds
- MPRIS music metadata and playback controls
- Previous/next, play/pause, and 10-second seek controls
- Expanded music view with elapsed/duration display when the player provides position data
- CPU and RAM usage from local Linux system metrics, plus thermal-zone temperature when exposed
- Battery percentage and charging state through UPower
- Six animated desktop companions: cat, fox, frog, bunny, penguin, and duck
- Click to expand; double-click to enlarge
- Drag upward to tuck the notch away; use its restore arrow to bring it back
- Preferences for modules, clock, pet choice, and compact mode
- Local-only operation; no network access

## Install or update

    git clone https://github.com/jimballs5555isbetter-alt/Notch.git
    cd Notch
    bash install.sh

For an existing checkout:

    cd ~/Notch
    git pull
    bash install.sh

Log out and back in, then enable or toggle Notch in GNOME Extensions.

## Uninstall

    bash uninstall.sh

## Notes

Music support depends on the media player's MPRIS implementation. Position and duration are only shown when exposed by the player. CPU and memory readings use /proc; temperature is optional because not every device exposes a thermal zone at the same path. Notch has not yet been runtime-tested on every GNOME Shell version in its metadata.
