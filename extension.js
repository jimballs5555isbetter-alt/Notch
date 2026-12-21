import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';
import Clutter from 'gi://Clutter';
import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';

const PLAYER_PATH = '/org/mpris/MediaPlayer2';
const PLAYER_IFACE = 'org.mpris.MediaPlayer2.Player';
const UPOWER_PATH = '/org/freedesktop/UPower/devices/DisplayDevice';
const UPOWER_IFACE = 'org.freedesktop.UPower.Device';
const PETS = ['cat', 'fox', 'frog', 'bunny', 'penguin', 'duck', 'slime', 'owl', 'axolotl', 'dragon', 'fish'];

export default class NotchExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        // Upgrade older installs whose saved toggles may have been disabled.
        // Apply visible defaults once, then leave all future user choices alone.
        if (this._settings.get_int('settings-version') < 1) {
            for (const key of ['show-clock', 'show-date', 'show-media', 'show-battery', 'show-monitor', 'show-pet'])
                this._settings.set_boolean(key, true);
            this._settings.set_int('settings-version', 1);
        }
        this._interfaceSettings = new Gio.Settings({ schema_id: 'org.gnome.desktop.interface' });
        this._colorSchemeChangedId = this._interfaceSettings.connect('changed::color-scheme', () => this._syncColorScheme());
        this._gtkThemeChangedId = this._interfaceSettings.connect('changed::gtk-theme', () => this._syncColorScheme());
        this._lastCpu = null;
        this._lastClick = 0;
        this._expanded = false;
        this._large = false;
        this._minimized = false;
        this._mediaAvailable = false;
        this._mediaPlaying = false;
        this._mediaPositionUs = 0;
        this._mediaDurationUs = 0;
        this._mediaPositionAt = 0;
        this._mediaTrackKey = '';
        this._mediaStatus = 'Stopped';
        this._showPet = true;
        this._showMedia = true;
        this._mprisProxies = new Map();
        this._sessionBus = null;
        this._systemBus = null;
        this._upowerProxy = null;
        this._buildUI();
        this._syncColorScheme();
        this._settingsChangedId = this._settings.connect('changed', () => this._syncSettings());
        this._clockTimer = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 1, () => {
            this._updateClock();
            return GLib.SOURCE_CONTINUE;
        });
        this._mediaTimer = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 2, () => {
            this._updateMedia();
            return GLib.SOURCE_CONTINUE;
        });
        this._progressTimer = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 1, () => {
            this._updateMediaProgress();
            return GLib.SOURCE_CONTINUE;
        });
        this._batteryTimer = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 30, () => {
            this._updateBattery();
            return GLib.SOURCE_CONTINUE;
        });
        this._monitorTimer = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 2, () => {
            this._updateMonitor();
            return GLib.SOURCE_CONTINUE;
        });
        this._syncSettings();
        this._updateClock();
        this._updateMedia();
        this._updateBattery();
        this._updateMonitor();
    }

    _syncColorScheme() {
        if (!this._root || !this._interfaceSettings)
            return;
        let scheme = 'default';
        let gtkTheme = '';
        try {
            scheme = this._interfaceSettings.get_string('color-scheme');
            gtkTheme = this._interfaceSettings.get_string('gtk-theme').toLowerCase();
        } catch (error) {
            // Keep the dark glass fallback if the desktop preference is unavailable.
        }
        const light = scheme === 'prefer-light' || (scheme === 'default' && !gtkTheme.includes('dark'));
        this._root.remove_style_class_name('notch-light');
        this._root.remove_style_class_name('notch-dark');
        this._root.add_style_class_name(light ? 'notch-light' : 'notch-dark');
    }

    _buildUI() {
        this._root = new St.BoxLayout({
            style_class: 'notch-root',
            orientation: Clutter.Orientation.VERTICAL,
            x_align: Clutter.ActorAlign.CENTER,
            y_align: Clutter.ActorAlign.CENTER,
            reactive: true,
            track_hover: true,
        });
        this._mainRow = new St.BoxLayout({ style_class: 'notch-main-row', orientation: Clutter.Orientation.HORIZONTAL });
        this._mainContent = new St.BoxLayout({ style_class: 'notch-main-content', orientation: Clutter.Orientation.HORIZONTAL });
        this._compactClock = new St.Label({ style_class: 'notch-compact-clock', y_align: Clutter.ActorAlign.CENTER });
        this._mainContent.add_child(this._compactClock);

        this._clockBox = new St.BoxLayout({ style_class: 'notch-clock', orientation: Clutter.Orientation.HORIZONTAL });
        this._clockLabel = new St.Label({ style_class: 'notch-clock-label', y_align: Clutter.ActorAlign.CENTER });
        this._dateLabel = new St.Label({ style_class: 'notch-date-label', y_align: Clutter.ActorAlign.CENTER });
        this._clockBox.add_child(this._clockLabel);
        this._clockBox.add_child(this._dateLabel);

        this._mediaBox = new St.BoxLayout({ style_class: 'notch-media', orientation: Clutter.Orientation.HORIZONTAL });
        this._mediaIcon = new St.Icon({ icon_name: 'audio-x-generic-symbolic', style_class: 'notch-media-icon' });
        this._trackLabel = new St.Label({ style_class: 'notch-track-label', text: 'No media playing', y_align: Clutter.ActorAlign.CENTER });
        this._rewindButton = this._makeButton('media-seek-backward-symbolic', 'Seek back ten seconds', () => this._seek(-10));
        this._previousButton = this._makeButton('media-skip-backward-symbolic', 'Previous track', () => this._control('Previous'));
        this._playButton = this._makeButton('media-playback-start-symbolic', 'Play or pause', () => this._control('PlayPause'));
        this._nextButton = this._makeButton('media-skip-forward-symbolic', 'Next track', () => this._control('Next'));
        this._forwardButton = this._makeButton('media-seek-forward-symbolic', 'Seek forward ten seconds', () => this._seek(10));
        this._mediaBox.add_child(this._mediaIcon);
        this._mediaBox.add_child(this._trackLabel);
        this._mainContent.add_child(this._mediaBox);

        this._batteryBox = new St.BoxLayout({ style_class: 'notch-battery', orientation: Clutter.Orientation.HORIZONTAL });
        this._batteryIcon = new St.Icon({ icon_name: 'battery-missing-symbolic', style_class: 'notch-battery-icon' });
        this._batteryLabel = new St.Label({ style_class: 'notch-battery-label', y_align: Clutter.ActorAlign.CENTER });
        this._batteryBox.add_child(this._batteryIcon);
        this._batteryBox.add_child(this._batteryLabel);

        this._pet = new St.Icon({ style_class: 'notch-pet', icon_size: 36, y_align: Clutter.ActorAlign.CENTER });
        this._setPetArtwork('cat');
        this._mainContent.add_child(this._pet);
        this._aquarium = new St.BoxLayout({ style_class: 'notch-aquarium', orientation: Clutter.Orientation.HORIZONTAL, y_align: Clutter.ActorAlign.CENTER, visible: false });
        this._aquariumFish = new St.Icon({ style_class: 'notch-aquarium-fish', icon_size: 34 });
        const bubbles = new St.BoxLayout({ style_class: 'notch-aquarium-bubbles', orientation: Clutter.Orientation.VERTICAL });
        this._bubbleOne = new St.Label({ style_class: 'notch-aquarium-bubble', text: '·' });
        this._bubbleTwo = new St.Label({ style_class: 'notch-aquarium-bubble small', text: '·' });
        bubbles.add_child(this._bubbleOne);
        bubbles.add_child(this._bubbleTwo);
        this._aquarium.add_child(this._aquariumFish);
        this._aquarium.add_child(bubbles);
        this._mainContent.add_child(this._aquarium);
        this._mainRow.add_child(this._mainContent);

        this._restoreButton = new St.Button({
            style_class: 'notch-restore',
            child: new St.Icon({ icon_name: 'chevron-down-symbolic' }),
            accessible_name: 'Restore Notch',
        });
        this._restoreButton.connect('clicked', () => this._setMinimized(false));
        this._mainRow.add_child(this._restoreButton);
        this._root.add_child(this._mainRow);

        this._expandedPanel = new St.BoxLayout({ style_class: 'notch-expanded-panel', orientation: Clutter.Orientation.VERTICAL });
        this._expandedTrack = new St.Label({ style_class: 'notch-expanded-track', text: 'Nothing playing', x_align: Clutter.ActorAlign.CENTER });
        this._expandedArtist = new St.Label({ style_class: 'notch-expanded-artist', text: 'Open a media player', x_align: Clutter.ActorAlign.CENTER });
        this._progressLabel = new St.Label({ style_class: 'notch-progress-label', text: '—:— / —:—', x_align: Clutter.ActorAlign.CENTER });
        this._expandedStats = new St.Label({ style_class: 'notch-stats', text: 'CPU —   RAM —   TEMP —', x_align: Clutter.ActorAlign.CENTER });
        this._petCaption = new St.Label({ style_class: 'notch-pet-caption', text: 'Your desktop companion', x_align: Clutter.ActorAlign.CENTER });
        this._mediaControlsRow = new St.BoxLayout({
            style_class: 'notch-media-controls',
            orientation: Clutter.Orientation.HORIZONTAL,
            x_align: Clutter.ActorAlign.CENTER,
        });
        for (const button of [this._rewindButton, this._previousButton, this._playButton,
            this._nextButton, this._forwardButton])
            this._mediaControlsRow.add_child(button);
        this._expandedPanel.add_child(this._expandedTrack);
        this._expandedPanel.add_child(this._expandedArtist);
        this._expandedPanel.add_child(this._mediaControlsRow);
        this._expandedPanel.add_child(this._progressLabel);
        this._expandedPanel.add_child(this._clockBox);
        this._expandedPanel.add_child(this._batteryBox);
        this._expandedPanel.add_child(this._expandedStats);
        this._expandedPanel.add_child(this._petCaption);
        this._root.add_child(this._expandedPanel);

        this._rootPressId = this._root.connect('button-press-event', (_actor, event) => this._onPress(event));
        this._rootMotionId = this._root.connect('motion-event', (_actor, event) => this._onMotion(event));
        this._rootReleaseId = this._root.connect('button-release-event', (_actor, event) => this._onRelease(event));
        this._panelButton = new PanelMenu.Button(0.5, this.metadata.name, true);
        this._panelButton.add_style_class_name('notch-panel-button');
        this._panelButton.add_child(this._root);
        Main.panel.addToStatusArea(this.uuid, this._panelButton, 0, 'center');
        // GNOME Shell automatically loads this extension's stylesheet.css.
    }

    _onPress(event) {
        if (event.get_button() !== 1)
            return Clutter.EVENT_PROPAGATE;
        let source = event.get_source();
        while (source && source !== this._root) {
            if (source instanceof St.Button)
                // Let the child button handle the click, but do not let the
                // parent PanelMenu.Button open its unused popup menu.
                return Clutter.EVENT_STOP;
            source = source.get_parent();
        }
        const [x, y] = event.get_coords();
        this._pressY = y;
        this._pressX = x;
        this._pressTime = event.get_time();
        this._dragged = false;
        // Keep the parent PanelMenu.Button from opening its empty popup menu.
        return Clutter.EVENT_STOP;
    }

    _onMotion(event) {
        if (this._pressY === undefined)
            return Clutter.EVENT_PROPAGATE;
        const [x, y] = event.get_coords();
        if (Math.abs(y - this._pressY) > 10 || Math.abs(x - this._pressX) > 10)
            this._dragged = true;
        return Clutter.EVENT_STOP;
    }

    _onRelease(event) {
        if (this._pressY === undefined)
            return Clutter.EVENT_PROPAGATE;
        const y = event.get_coords()[1];
        const deltaY = y - this._pressY;
        const wasDragged = this._dragged;
        delete this._pressY;
        delete this._pressX;
        if (wasDragged && deltaY < -35) {
            this._setMinimized(true);
            return Clutter.EVENT_STOP;
        }
        if (!wasDragged) {
            const now = event.get_time();
            if (now - this._lastClick < 350) {
                this._large = !this._large;
                this._expanded = true;
                this._lastClick = 0;
            } else {
                this._expanded = !this._expanded;
                if (!this._expanded)
                    this._large = false;
                this._lastClick = now;
            }
            this._applyPanelState();
        }
        return Clutter.EVENT_STOP;
    }

    _setMinimized(minimized) {
        this._minimized = minimized;
        this._applyPanelState();
    }

    _setStyleClass(actor, className, enabled) {
        if (!actor)
            return;
        if (enabled)
            actor.add_style_class_name(className);
        else
            actor.remove_style_class_name(className);
    }

    _applyPanelState() {
        this._mainContent.visible = !this._minimized;
        this._restoreButton.visible = this._minimized;
        this._mediaBox.visible = this._showMedia && this._mediaAvailable && !this._minimized;
        const companionVisible = this._showPet && !this._minimized;
        this._pet.visible = companionVisible && !this._aquariumMode;
        this._aquarium.visible = companionVisible && this._aquariumMode;
        this._petCaption.visible = companionVisible && this._expanded;
        this._expandedPanel.visible = this._expanded && !this._minimized;
        this._mediaControlsRow.visible = this._mediaControlsEnabled && this._mediaAvailable && this._expanded && !this._minimized;
        this._setStyleClass(this._root, 'notch-expanded', this._expanded && !this._minimized);
        this._setStyleClass(this._root, 'notch-large', this._large && !this._minimized);
        this._setStyleClass(this._root, 'notch-minimized', this._minimized);
    }

    _makeButton(iconName, accessibleName, callback) {
        const button = new St.Button({
            style_class: 'notch-control',
            can_focus: true,
            track_hover: true,
            child: new St.Icon({ icon_name: iconName, style_class: 'notch-control-icon' }),
            accessible_name: accessibleName,
        });
        button.connect('clicked', callback);
        return button;
    }

    _syncSettings() {
        const showClock = this._settings.get_boolean('show-clock');
        const showDate = this._settings.get_boolean('show-date');
        const showMedia = this._settings.get_boolean('show-media');
        const showBattery = this._settings.get_boolean('show-battery');
        const showMonitor = this._settings.get_boolean('show-monitor');
        const showPet = this._settings.get_boolean('show-pet');
        this._clockBox.visible = showClock || showDate;
        this._compactClock.visible = showClock || showDate;
        this._clockLabel.visible = showClock;
        this._dateLabel.visible = showDate;
        this._mediaControlsEnabled = showMedia;
        this._expandedTrack.visible = showMedia;
        this._expandedArtist.visible = showMedia;
        this._progressLabel.visible = showMedia;
        this._batteryBox.visible = showBattery;
        this._monitorEnabled = showMonitor;
        this._showPet = showPet;
        this._showMedia = showMedia;
        this._aquariumMode = this._settings.get_boolean('aquarium-mode');
        this._syncPetAnimation(showPet);
        const pet = this._settings.get_string('pet-type');
        this._setPetArtwork(pet);
        const fishFile = Gio.File.new_for_path(`${this.path}/pets/fish.svg`);
        this._aquariumFish.gicon = new Gio.FileIcon({ file: fishFile });
        this._aquarium.accessible_name = 'Aquarium with a swimming fish';
        this._petCaption.text = this._aquariumMode ? 'A little aquarium' : `Your ${pet} companion`;
        this._petCaption.visible = showPet;
        this._expandedStats.visible = showMonitor;
        this._setStyleClass(this._root, 'notch-compact', this._settings.get_boolean('compact-mode'));
        this._updateClock();
        this._updateBattery();
        this._updateMonitor();
        this._applyPanelState();
        this._syncColorScheme();
    }

    _setPetArtwork(name) {
        const pet = PETS.includes(name) ? name : 'cat';
        const file = Gio.File.new_for_path(`${this.path}/pets/${pet}.svg`);
        this._pet.gicon = new Gio.FileIcon({ file });
        this._pet.accessible_name = `${pet} companion`;
    }

    _syncPetAnimation(enabled) {
        if (enabled && !this._petTimer) {
            this._petTimer = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 1900, () => {
                if (this._pet?.visible) {
                    const targetY = this._petUp ? 0 : -3;
                    this._petUp = !this._petUp;
                    this._pet.ease({ translation_y: targetY, duration: 700, mode: Clutter.AnimationMode.EASE_IN_OUT });
                }
                if (this._aquarium?.visible) {
                    const direction = this._fishDirection ? -1 : 1;
                    this._fishDirection = !this._fishDirection;
                    this._aquariumFish.ease({ translation_x: direction * 12, duration: 1800, mode: Clutter.AnimationMode.EASE_IN_OUT });
                    // Reset bubbles below their resting point so each cycle visibly rises.
                    this._bubbleOne.translation_y = 7;
                    this._bubbleTwo.translation_y = 10;
                    this._bubbleOne.ease({ translation_y: -5, duration: 1500, mode: Clutter.AnimationMode.EASE_OUT });
                    this._bubbleTwo.ease({ translation_y: -8, duration: 1700, mode: Clutter.AnimationMode.EASE_OUT });
                }
                return GLib.SOURCE_CONTINUE;
            });
        } else if (!enabled && this._petTimer) {
            GLib.Source.remove(this._petTimer);
            this._petTimer = null;
            this._pet.translation_y = 0;
            this._aquariumFish.translation_x = 0;
        }
    }

    _updateClock() {
        if (!this._clockLabel || !this._dateLabel)
            return GLib.SOURCE_REMOVE;
        const now = GLib.DateTime.new_now_local();
        const use12Hour = this._settings.get_boolean('use-12-hour');
        const showSeconds = this._settings.get_boolean('show-seconds');
        const format = use12Hour ? (showSeconds ? '%I:%M:%S %p' : '%I:%M %p')
            : (showSeconds ? '%H:%M:%S' : '%H:%M');
        this._clockLabel.text = now.format(format) ?? '';
        this._dateLabel.text = now.format('%a, %d %b') ?? '';
        const compactParts = [];
        if (this._settings.get_boolean('show-clock'))
            compactParts.push(now.format(format) ?? '');
        if (this._settings.get_boolean('show-date'))
            compactParts.push(now.format('%a, %d %b') ?? '');
        this._compactClock.text = compactParts.filter(Boolean).join('  ·  ');
        return GLib.SOURCE_CONTINUE;
    }

    _readText(path) {
        try {
            const [, bytes] = GLib.file_get_contents(path);
            return new TextDecoder().decode(bytes);
        } catch (error) {
            return null;
        }
    }

    _updateMonitor() {
        if (!this._monitorEnabled)
            return GLib.SOURCE_CONTINUE;
        try {
            const stat = this._readText('/proc/stat');
            const mem = this._readText('/proc/meminfo');
            if (!stat || !mem)
                throw new Error('System metrics unavailable');
            const cpuLine = stat.split('\n')[0].trim().split(/\s+/).slice(1).map(Number);
            const idle = cpuLine[3] + (cpuLine[4] || 0);
            const total = cpuLine.reduce((sum, value) => sum + value, 0);
            let cpu = null;
            if (this._lastCpu) {
                const totalDelta = total - this._lastCpu.total;
                const idleDelta = idle - this._lastCpu.idle;
                cpu = totalDelta > 0 ? Math.round(100 * (1 - idleDelta / totalDelta)) : 0;
            }
            this._lastCpu = { total, idle };
            const values = Object.fromEntries(mem.split('\n').map(line => {
                const [key, value] = line.split(':');
                return [key, Number.parseInt(value, 10) || 0];
            }));
            const totalRam = values.MemTotal || 0;
            const available = values.MemAvailable || 0;
            const used = totalRam - available;
            const ramPercent = totalRam ? Math.round(used / totalRam * 100) : 0;
            const temp = this._readCpuTemperature();
            const usedGiB = used / 1024 / 1024;
            const totalGiB = totalRam / 1024 / 1024;
            const cpuText = cpu === null ? '—' : `${cpu}%`;
            const ramText = totalRam ? `${ramPercent}% (${usedGiB.toFixed(1)}/${totalGiB.toFixed(1)} GiB)` : '—';
            const tempText = temp !== null ? `${temp}°C` : '—';
            this._expandedStats.text = `CPU ${cpuText}     RAM ${ramText}     CPU TEMP ${tempText}`;
        } catch (error) {
            this._expandedStats.text = 'System monitor unavailable';
        }
        return GLib.SOURCE_CONTINUE;
    }

    _readCpuTemperature() {
        // Thermal zone 0 is not guaranteed to be the CPU on every laptop.
        try {
            const root = Gio.File.new_for_path('/sys/class/thermal');
            const enumerator = root.enumerate_children('standard::name', Gio.FileQueryInfoFlags.NONE, null);
            let best = null;
            let info;
            while ((info = enumerator.next_file(null)) !== null) {
                const name = info.get_name();
                if (!/^thermal_zone\d+$/.test(name))
                    continue;
                const base = `/sys/class/thermal/${name}`;
                const type = (this._readText(`${base}/type`) ?? '').trim().toLowerCase();
                if (!/(cpu|package|x86_pkg|soc|tctl|tdie)/.test(type))
                    continue;
                const raw = Number.parseInt(this._readText(`${base}/temp`) ?? '', 10);
                if (Number.isFinite(raw) && raw > 0) {
                    best = Math.round(raw / 1000);
                    if (/package|x86_pkg|tctl|tdie/.test(type))
                        break;
                }
            }
            enumerator.close(null);
            return best;
        } catch (error) {
            return null;
        }
    }

    _getPlayer() {
        try {
            if (!this._sessionBus)
                this._sessionBus = Gio.bus_get_sync(Gio.BusType.SESSION, null);
            const result = this._sessionBus.call_sync('org.freedesktop.DBus', '/org/freedesktop/DBus',
                'org.freedesktop.DBus', 'ListNames', null, new GLib.VariantType('(as)'),
                Gio.DBusCallFlags.NONE, 300, null);
            const names = result.deep_unpack()[0].filter(name => name.startsWith('org.mpris.MediaPlayer2.'));
            const ordered = [
                ...names.filter(name => name.toLowerCase().includes('spotify')),
                ...names.filter(name => name.toLowerCase().includes('firefox')),
                ...names.filter(name => !name.toLowerCase().includes('spotify') &&
                    !name.toLowerCase().includes('firefox')),
            ];
            const activeNames = new Set(ordered);
            for (const name of this._mprisProxies.keys()) {
                if (!activeNames.has(name))
                    this._mprisProxies.delete(name);
            }
            const players = ordered.map(name => {
                try {
                    let player = this._mprisProxies.get(name);
                    if (!player) {
                        player = Gio.DBusProxy.new_sync(this._sessionBus, Gio.DBusProxyFlags.NONE, null,
                            name, PLAYER_PATH, PLAYER_IFACE, null);
                        this._mprisProxies.set(name, player);
                    }
                    return player;
                } catch (error) {
                    this._mprisProxies.delete(name);
                    return null;
                }
            }).filter(Boolean);
            return players.find(player =>
                player.get_cached_property('PlaybackStatus')?.unpack() === 'Playing'
            ) ?? players[0] ?? null;
        } catch (error) {
            return null;
        }
    }

    _updateMedia() {
        if (!this._trackLabel)
            return GLib.SOURCE_REMOVE;
        this._player = this._getPlayer();
        if (!this._player) {
            this._mediaAvailable = false;
            this._mediaPlaying = false;
            this._mediaTrackKey = '';
            this._mediaPositionUs = 0;
            this._mediaDurationUs = 0;
            this._mediaPositionAt = 0;
            this._mediaStatus = 'Stopped';
            this._mediaIcon.visible = false;
            this._trackLabel.visible = false;
            this._applyPanelState();
            this._trackLabel.text = '';
            this._expandedTrack.text = 'Nothing playing';
            this._expandedArtist.text = 'Start music in a compatible player';
            this._progressLabel.text = '—:— / —:—';
            this._mediaIcon.icon_name = 'audio-x-generic-symbolic';
            this._playButton.child.icon_name = 'media-playback-start-symbolic';
            this._setMediaControlCapabilities();
            return GLib.SOURCE_CONTINUE;
        }
        try {
            this._mediaAvailable = true;
            this._applyPanelState();
            this._mediaIcon.visible = true;
            this._trackLabel.visible = true;
            const metadata = this._player.get_cached_property('Metadata')?.deep_unpack() ?? {};
            const title = metadata['xesam:title'] ?? 'Unknown track';
            const artists = metadata['xesam:artist'] ?? [];
            const artist = Array.isArray(artists) ? artists.join(', ') : String(artists);
            this._trackLabel.text = title;
            this._expandedTrack.text = title;
            this._expandedArtist.text = artist || 'Unknown artist';
            const status = this._player.get_cached_property('PlaybackStatus')?.unpack() ?? 'Stopped';
            const playing = status === 'Playing';
            this._mediaPlaying = playing;
            const duration = Number(metadata['mpris:length']?.unpack?.() ?? metadata['mpris:length'] ?? 0);
            const trackKey = [metadata['mpris:trackid']?.unpack?.() ?? metadata['mpris:trackid'] ?? '', title, artist, duration].join('|');
            const cachedPosition = Number(this._player.get_cached_property('Position')?.unpack() ?? 0);
            const now = GLib.get_monotonic_time();
            if (trackKey !== this._mediaTrackKey || status !== this._mediaStatus) {
                this._mediaPositionUs = Math.max(0, cachedPosition);
                this._mediaPositionAt = now;
                this._mediaTrackKey = trackKey;
                this._mediaStatus = status;
            } else if (!playing) {
                this._mediaPositionUs = Math.max(0, cachedPosition);
                this._mediaPositionAt = now;
            }
            this._mediaDurationUs = Number.isFinite(duration) ? Math.max(0, duration) : 0;
            this._playButton.child.icon_name = playing
                ? 'media-playback-pause-symbolic' : 'media-playback-start-symbolic';
            this._mediaIcon.icon_name = playing ? 'audio-volume-high-symbolic' : 'audio-x-generic-symbolic';
            const position = this._mediaPositionUs + (playing ? Math.max(0, now - this._mediaPositionAt) : 0);
            this._progressLabel.text = `${this._formatTime(position)} / ${this._formatTime(this._mediaDurationUs)}`;
            this._setMediaControlCapabilities();
            this._applyPanelState();
        } catch (error) {
            this._mediaAvailable = false;
            this._mediaPlaying = false;
            this._mediaTrackKey = '';
            this._mediaPositionUs = 0;
            this._mediaDurationUs = 0;
            this._mediaPositionAt = 0;
            this._mediaStatus = 'Stopped';
            this._mediaIcon.visible = false;
            this._trackLabel.visible = false;
            this._applyPanelState();
            this._trackLabel.text = '';
            this._setMediaControlCapabilities();
            this._applyPanelState();
        }
        return GLib.SOURCE_CONTINUE;
    }

    _updateMediaProgress() {
        if (!this._progressLabel || !this._mediaAvailable)
            return GLib.SOURCE_CONTINUE;

        const now = GLib.get_monotonic_time();
        let position = this._mediaPositionUs;
        if (this._mediaPlaying)
            position += Math.max(0, now - this._mediaPositionAt);

        if (this._mediaDurationUs > 0)
            position = Math.min(position, this._mediaDurationUs);

        this._progressLabel.text =
            `${this._formatTime(position)} / ${this._formatTime(this._mediaDurationUs)}`;
        return GLib.SOURCE_CONTINUE;
    }

    _formatTime(microseconds) {
        const seconds = Math.max(0, Math.floor(Number(microseconds) / 1000000) || 0);
        return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    }

    _setMediaControlCapabilities() {
        const can = name => this._player?.get_cached_property(name)?.unpack() ?? false;
        const capabilities = [can('CanSeek'), can('CanGoPrevious'), can('CanPause') || can('CanPlay'), can('CanGoNext'), can('CanSeek')];
        const buttons = [this._rewindButton, this._previousButton, this._playButton, this._nextButton, this._forwardButton];
        buttons.forEach((button, index) => {
            button.reactive = this._mediaAvailable && capabilities[index];
            button.can_focus = button.reactive;
            button.opacity = button.reactive ? 255 : 95;
        });
    }

    _control(method) {
        if (!this._player)
            return;
        this._player.call(method, null, Gio.DBusCallFlags.NONE, 1000, null, (proxy, result) => {
            try {
                proxy.call_finish(result);
                this._updateMedia();
            } catch (error) {
                console.debug(`Notch media command failed: ${error.message}`);
            }
        });
    }

    _seek(seconds) {
        if (!this._player || !(this._player.get_cached_property('CanSeek')?.unpack() ?? false))
            return;
        this._player.call('Seek', new GLib.Variant('(x)', [seconds * 1000000]),
            Gio.DBusCallFlags.NONE, 1000, null, (proxy, result) => {
                try {
                    proxy.call_finish(result);
                    this._updateMedia();
                } catch (error) {
                    console.debug(`Notch seek failed: ${error.message}`);
                }
            });
    }

    _updateBattery() {
        if (!this._batteryBox)
            return GLib.SOURCE_REMOVE;
        try {
            if (!this._upowerProxy) {
                this._systemBus = Gio.bus_get_sync(Gio.BusType.SYSTEM, null);
                this._upowerProxy = Gio.DBusProxy.new_sync(this._systemBus, Gio.DBusProxyFlags.NONE, null,
                    'org.freedesktop.UPower', UPOWER_PATH, UPOWER_IFACE, null);
            }
            const proxy = this._upowerProxy;
            const present = proxy.get_cached_property('IsPresent')?.unpack() ?? false;
            if (!present) {
                this._batteryLabel.text = 'No battery';
                this._batteryIcon.icon_name = 'battery-missing-symbolic';
                return GLib.SOURCE_CONTINUE;
            }
            const percentage = Math.round(proxy.get_cached_property('Percentage')?.unpack() ?? 0);
            const state = proxy.get_cached_property('State')?.unpack() ?? 0;
            const charging = state === 1;
            const full = state === 4;
            const level = String(Math.max(10, Math.min(100, Math.round(percentage / 10) * 10)));
            this._batteryIcon.icon_name = charging ? 'battery-good-charging-symbolic' :
                full ? 'battery-full-charged-symbolic' : `battery-level-${level}-symbolic`;
            this._batteryLabel.text = `${percentage}%${charging ? ' +' : ''}`;
        } catch (error) {
            this._batteryLabel.text = 'Battery N/A';
            this._batteryIcon.icon_name = 'battery-missing-symbolic';
        }
        return GLib.SOURCE_CONTINUE;
    }

    disable() {
        for (const timer of [this._clockTimer, this._mediaTimer, this._progressTimer, this._batteryTimer, this._monitorTimer, this._petTimer]) {
            if (timer)
                GLib.Source.remove(timer);
        }
        if (this._settingsChangedId && this._settings)
            this._settings.disconnect(this._settingsChangedId);
        if (this._interfaceSettings) {
            if (this._colorSchemeChangedId)
                this._interfaceSettings.disconnect(this._colorSchemeChangedId);
            if (this._gtkThemeChangedId)
                this._interfaceSettings.disconnect(this._gtkThemeChangedId);
        }
        if (this._root) {
            this._root.disconnect(this._rootPressId);
            this._root.disconnect(this._rootMotionId);
            this._root.disconnect(this._rootReleaseId);
        }
        if (this._panelButton) {
            this._panelButton.destroy();
            this._panelButton = null;
        } else if (this._root) {
            const parent = this._root.get_parent();
            if (parent)
                parent.remove_child(this._root);
            this._root.destroy();
        }
        this._root = null;
        this._mediaControlsRow = null;
        this._player = null;
        this._mprisProxies?.clear();
        this._sessionBus = null;
        this._systemBus = null;
        this._upowerProxy = null;
        this._settings = null;
        this._interfaceSettings = null;
    }
}
