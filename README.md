# Notch v10

A pure-black, Dynamic Island-style hub attached to the centre of the GNOME top panel.

## Appearance and interaction

- Compact black pill with a subtle edge, soft shadow and restrained red controls
- Collapsed view shows enabled clock/date, media and companion modules without needing to open the panel
- Existing installations receive a one-time migration enabling the standard modules; later preference choices are preserved
- Click once to expand; double-click to enlarge; drag upward to tuck away
- Click the restore arrow to bring back a tucked-away notch
- Expanded layout separates media details, playback controls, clock, battery, system metrics and companion caption
- Compact mode reduces padding and spacing
- Aquarium mode uses a blue glass tank, goldfish artwork and continuously rising bubbles

## Features

- Live clock and date, 12/24-hour format, optional seconds
- MPRIS track title, artist, playback state and elapsed/duration display
- Play/pause, previous/next and ±10-second seek controls, gated by player capabilities
- Media progress refreshes once per second independently of metadata polling
- CPU utilization, memory utilization and used/total RAM
- Best-effort CPU/package temperature from identified thermal zones
- Battery percentage, charging state and freedesktop battery icons through UPower
- Eleven illustrated companions: cat, fox, frog, bunny, penguin, duck, slime, owl, axolotl, dragon and fish
- Optional aquarium presentation with a swimming fish and repeating bubble animation
- Preferences for modules, clock format, companion, aquarium mode and compact layout
- Registers as a standard GNOME panel status-area indicator for compatibility with Multi Monitor Bar
- Local-only operation; no network access

## Preferences

Open the GNOME Extensions app, select Notch, then open its preferences.

- **Modules:** clock, date, media, battery, system monitor and companion visibility
- **Clock:** 12-hour or 24-hour time and optional seconds
- **Your companion:** choose one of eleven illustrated companions or enable aquarium mode
- **Layout and interaction:** compact mode and gesture reference

## Multi-monitor setup

Notch registers in GNOME's primary panel status area under the role:

    notch@jimballs5555isbetter-alt

With **Multi Monitor Bar** (`multi-monitors-bar@frederykabryan`), open that extension's preferences and use its indicator-transfer controls to assign Notch to a secondary monitor. Multi Monitor Bar transfers the indicator container: Notch moves to the selected panel rather than being independently duplicated on every monitor. To return it to the primary panel, remove the Notch assignment in Multi Monitor Bar's indicator-transfer settings.

This integration uses Multi Monitor Bar's normal status-area indicator transfer path; Notch does not import or patch Multi Monitor Bar internals. The two extensions should be enabled together, and their actual panel layout should be checked after logging back into GNOME.

## Install or update

From an existing checkout:

    cd ~/Notch
    git switch v4-isle-hybrid
    git pull --ff-only
    bash install.sh

Then log out and back in to GNOME, or restart the GNOME session where supported. Enable the extension:

    gnome-extensions enable notch@jimballs5555isbetter-alt

## Uninstall

    cd ~/Notch
    bash uninstall.sh

## Troubleshooting

    gnome-extensions info notch@jimballs5555isbetter-alt
    journalctl --user -b | grep -iE 'notch|gnome-shell'

Confirm the installed folder exists:

    ~/.local/share/gnome-shell/extensions/notch@jimballs5555isbetter-alt

## Compatibility and testing

The extension declares GNOME Shell 45–51 compatibility. CI checks JavaScript module syntax, shell-script syntax, metadata, GSettings schema compilation, settings-key consistency and companion SVG validity. These are static checks: they do not render the GNOME Shell UI or replace live testing on each supported GNOME version.

Media support depends on the player's MPRIS implementation. Individual controls are enabled only when the player advertises the relevant capability. CPU and memory values come from Linux `/proc`; CPU temperature is optional. Battery information depends on UPower.
