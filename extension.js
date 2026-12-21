import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';
import Clutter from 'gi://Clutter';
import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

const PLAYER_IFACE = 'org.mpris.MediaPlayer2.Player';
const PLAYER_PATH = '/org/mpris/MediaPlayer2';

export default class NotchExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._buildUI();
        this._settingsChangedId = this._settings.connect('changed', () => this._syncSettings());
        this._clockTimer = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 1, () => {
            this._updateClock();
            return GLib.SOURCE_CONTINUE;
        });
        this._mediaTimer = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 3, () => {
            this._updateMedia();
            return GLib.SOURCE_CONTINUE;
        });
        this._syncSettings();
        this._updateClock();
        this._updateMedia();
    }

    _buildUI() {
        this._root = new St.BoxLayout({
            style_class: 'notch-root',
            vertical: false,
            x_align: Clutter.ActorAlign.CENTER,
            y_align: Clutter.ActorAlign.CENTER,
        });

        this._clockBox = new St.BoxLayout({ style_class: 'notch-clock', vertical: false });
        this._clockLabel = new St.Label({ style_class: 'notch-clock-label', y_align: Clutter.ActorAlign.CENTER });
        this._dateLabel = new St.Label({ style_class: 'notch-date-label', y_align: Clutter.ActorAlign.CENTER });
        this._clockBox.add_child(this._clockLabel);
        this._clockBox.add_child(this._dateLabel);
        this._root.add_child(this._clockBox);

        this._mediaBox = new St.BoxLayout({ style_class: 'notch-media', vertical: false });
        this._trackLabel = new St.Label({
            style_class: 'notch-track-label',
            text: 'No media playing',
            y_align: Clutter.ActorAlign.CENTER,
        });
        this._previousButton = this._makeButton('media-skip-backward-symbolic', 'Previous track', () => this._control('Previous'));
        this._playButton = this._makeButton('media-playback-start-symbolic', 'Play or pause', () => this._control('PlayPause'));
        this._nextButton = this._makeButton('media-skip-forward-symbolic', 'Next track', () => this._control('Next'));
        this._mediaBox.add_child(this._trackLabel);
        this._mediaBox.add_child(this._previousButton);
        this._mediaBox.add_child(this._playButton);
        this._mediaBox.add_child(this._nextButton);
        this._root.add_child(this._mediaBox);

        Main.panel._centerBox.insert_child_at_index(this._root, 0);
        this._stylesheet = this.getStylesheet();
        if (this._stylesheet)
            Main.themeManager.loadStylesheet(this._stylesheet);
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
        const compact = this._settings.get_boolean('compact-mode');
        this._clockBox.visible = showClock || showDate;
        this._clockLabel.visible = showClock;
        this._dateLabel.visible = showDate;
        this._mediaBox.visible = showMedia;
        this._root.toggle_style_class_name('notch-compact', compact);
        this._updateClock();
    }

    _updateClock() {
        if (!this._clockLabel || !this._dateLabel)
            return GLib.SOURCE_REMOVE;
        const now = GLib.DateTime.new_now_local();
        this._clockLabel.text = now.format('%H:%M') ?? '';
        this._dateLabel.text = now.format('%a, %d %b') ?? '';
        return GLib.SOURCE_CONTINUE;
    }

    _getPlayer() {
        try {
            const bus = Gio.bus_get_sync(Gio.BusType.SESSION, null);
            const result = bus.call_sync(
                'org.freedesktop.DBus',
                '/org/freedesktop/DBus',
                'org.freedesktop.DBus',
                'ListNames',
                null,
                new GLib.VariantType('(as)'),
                Gio.DBusCallFlags.NONE,
                1000,
                null
            );
            const names = result.deep_unpack()[0].filter(name => name.startsWith('org.mpris.MediaPlayer2.'));
            if (names.length === 0)
                return null;
            const preferred = names.find(name => name.toLowerCase().includes('spotify')) ??
                names.find(name => name.toLowerCase().includes('firefox')) ?? names[0];
            return Gio.DBusProxy.new_sync(
                Gio.BusType.SESSION, Gio.DBusProxyFlags.NONE, null,
                preferred, PLAYER_PATH, PLAYER_IFACE, null
            );
        } catch (error) {
            return null;
        }
    }

    _updateMedia() {
        if (!this._trackLabel)
            return GLib.SOURCE_REMOVE;
        this._player = this._getPlayer();
        if (!this._player) {
            this._trackLabel.text = 'No media playing';
            this._playButton.child.icon_name = 'media-playback-start-symbolic';
            this._setMediaControlsSensitive(false);
            return GLib.SOURCE_CONTINUE;
        }
        try {
            const metadataVariant = this._player.get_cached_property('Metadata');
            const metadata = metadataVariant ? metadataVariant.deep_unpack() : {};
            const title = metadata['xesam:title'] ?? 'Unknown track';
            const artists = metadata['xesam:artist'] ?? [];
            const artist = Array.isArray(artists) ? artists.join(', ') : String(artists);
            this._trackLabel.text = artist ? `${title} — ${artist}` : title;
            const statusVariant = this._player.get_cached_property('PlaybackStatus');
            const playing = statusVariant?.unpack() === 'Playing';
            this._playButton.child.icon_name = playing
                ? 'media-playback-pause-symbolic' : 'media-playback-start-symbolic';
            this._setMediaControlsSensitive(true);
        } catch (error) {
            this._trackLabel.text = 'Media unavailable';
            this._setMediaControlsSensitive(false);
        }
        return GLib.SOURCE_CONTINUE;
    }

    _setMediaControlsSensitive(sensitive) {
        for (const button of [this._previousButton, this._playButton, this._nextButton]) {
            button.reactive = sensitive;
            button.opacity = sensitive ? 255 : 120;
        }
    }

    _control(method) {
        if (!this._player)
            return;
        this._player.call(method, null, Gio.DBusCallFlags.NONE, 1000, null, (proxy, result) => {
            try {
                proxy.call_finish(result);
                this._updateMedia();
            } catch (error) {
                console.debug(`Notch: media command failed: ${error.message}`);
            }
        });
    }

    disable() {
        if (this._clockTimer)
            GLib.Source.remove(this._clockTimer);
        if (this._mediaTimer)
            GLib.Source.remove(this._mediaTimer);
        if (this._settingsChangedId)
            this._settings.disconnect(this._settingsChangedId);
        if (this._stylesheet) {
            Main.themeManager.unloadStylesheet(this._stylesheet);
            this._stylesheet = null;
        }
        if (this._root) {
            Main.panel._centerBox.remove_child(this._root);
            this._root.destroy();
        }
        this._root = null;
        this._player = null;
        this._settings = null;
    }
}
