import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';
import { ExtensionPreferences } from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class NotchPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        const page = new Adw.PreferencesPage({ title: 'Notch', icon_name: 'view-grid-symbolic' });

        const display = new Adw.PreferencesGroup({
            title: 'Display',
            description: 'Choose which modules appear in the top-bar notch.',
        });
        this._addSwitch(display, settings, 'show-clock', 'Show clock', 'Display the current time.');
        this._addSwitch(display, settings, 'show-date', 'Show date', 'Display the current date.');
        this._addSwitch(display, settings, 'show-media', 'Show media controls', 'Show the current track and playback buttons.');
        this._addSwitch(display, settings, 'show-battery', 'Show battery', 'Display laptop battery percentage and charging state.');
        page.add(display);

        const clock = new Adw.PreferencesGroup({
            title: 'Clock',
            description: 'Fine-tune the time display.',
        });
        this._addSwitch(clock, settings, 'use-12-hour', '12-hour clock', 'Use AM/PM instead of 24-hour time.');
        this._addSwitch(clock, settings, 'show-seconds', 'Show seconds', 'Display seconds in the clock.');
        page.add(clock);

        const layout = new Adw.PreferencesGroup({ title: 'Layout' });
        this._addSwitch(layout, settings, 'compact-mode', 'Compact mode', 'Reduce spacing and padding.');
        page.add(layout);

        window.add(page);
    }

    _addSwitch(group, settings, key, title, subtitle) {
        const row = new Adw.ActionRow({ title, subtitle });
        const toggle = new Gtk.Switch({
            active: settings.get_boolean(key),
            valign: Gtk.Align.CENTER,
        });
        settings.bind(key, toggle, 'active', Gio.SettingsBindFlags.DEFAULT);
        row.add_suffix(toggle);
        row.activatable_widget = toggle;
        group.add(row);
    }
}
