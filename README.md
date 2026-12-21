# Notch v4

An Isle-inspired, adaptive glass Dynamic Island for GNOME Shell 45+.

## Design

- Hybrid layout: a compact top-bar pill that expands into a dashboard
- Frosted-glass styling with a subtle red accent
- Surface, borders, and text adapt to GNOME's light/dark appearance preference
- Compact mode and optional modules

## Features

- Live clock and date, with 12/24-hour format and optional seconds
- MPRIS media metadata and playback controls
- Previous/next, play/pause, and 10-second seek controls
- Expanded media details with elapsed/duration when the player exposes them
- CPU and RAM usage from local Linux system metrics, plus optional thermal-zone temperature
- Battery percentage and charging state through UPower
- Optional desktop companion (off by default)
- Click to expand; double-click to enlarge
- Drag upward to tuck the pill away; use the restore arrow to bring it back
- Preferences for modules, clock, companion, and compact mode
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

Theme adaptation follows GNOME's `color-scheme` preference and GTK theme name. Media support depends on the player's MPRIS implementation. CPU and memory readings use `/proc`; temperature is optional because hardware exposes different thermal zones. The extension has not yet been runtime-tested on every GNOME Shell version listed in its metadata.
