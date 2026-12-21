# Notch v7

A pure-black, Dynamic Island-style hub attached to the centre of the GNOME top panel.

## Design

- Compact rounded black pill, centred and attached to the top panel
- Shows the current media track when a player is active, including paused tracks
- Shows a companion when media is unavailable or hidden, with an optional glass aquarium
- Click to expand; double-click to enlarge; drag upward to tuck away
- Expanded layout gives media, clock, battery and system information room to breathe
- Restrained red controls and keyboard focus styling

## Features

- Live clock and date, 12/24-hour format, optional seconds
- MPRIS media title, artist, playback state and elapsed/duration display
- Play/pause, previous/next, and seek controls where the player advertises support
- Media elapsed time refreshes once per second independently of player metadata polling
- CPU usage and memory percentage plus used/total RAM in GiB
- Best-effort CPU temperature from thermal zones identified as CPU/package sensors
- Battery percentage and charging state through UPower, with valid freedesktop battery icon names
- Eleven companion choices, including a new fish
- Aquarium mode with blue layered water, glass highlights, swimming fish and rising bubbles
- Larger aquarium presentation when the notch is expanded
- Preferences for modules, clock format, pet choice, aquarium mode and compact mode
- Local-only operation; no network access

## Install or update

From an existing checkout:

    cd ~/Notch
    git switch v4-isle-hybrid
    git pull --ff-only
    bash install.sh

Log out of GNOME and back in after updating, then enable Notch from the Extensions app or run:

    gnome-extensions enable notch@jimballs5555isbetter-alt

## Uninstall

    cd ~/Notch
    bash uninstall.sh

## Troubleshooting

Inspect the extension state:

    gnome-extensions info notch@jimballs5555isbetter-alt

Inspect recent GNOME Shell errors:

    journalctl --user -b | grep -iE 'notch|gnome-shell'

If GNOME reports that the extension does not exist after installation, confirm that this folder exists:

    ~/.local/share/gnome-shell/extensions/notch@jimballs5555isbetter-alt

## Compatibility notes

Media support depends on the player's MPRIS implementation. Individual controls are enabled only when the player reports that the corresponding operation is supported. CPU and memory data come from Linux `/proc`; CPU temperature is optional and is shown only when a thermal zone identifies itself as a CPU/package sensor. Battery data depends on UPower. Static CI checks validate syntax, metadata, schemas and selected regressions; they do not replace live testing on each GNOME Shell release. Nested media controls stop the parent panel button from opening an empty menu.
