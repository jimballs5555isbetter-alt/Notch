import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';
import { ExtensionPreferences } from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class NotchPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        const page = new Adw.PreferencesPage({ title: 'Notch', icon_name: 'view-grid-symbolic' });
        const group = new Adw.PreferencesGroup({
            title: 'Display',
            description: 'Choose what appears in the top-bar notch.',
        });
        const options = [
            ['show-clock', 'Show clock', 'Display the current time.'],
            ['show-date', 'Show date', 'Display the current date.'],
            ['show-media', 'Show media controls', 'Show track information and playback buttons.'],
            ['compact-mode', 'Compact mode', 'Use a smaller notch with tighter spacing.'],
        ];
        for (const [key, title, subtitle] of options) {
            const row = new Adw.ActionRow({ title, subtitle });
            const toggle = new Gtk.Switch({ active: settings.get_boolean(key), valign: Gtk.Align.CENTER });
            settings.bind(key, toggle, 'active', Gio.SettingsBindFlags.DEFAULT);
            row.add_suffix(toggle);
            row.activatable_widget = toggle;
            group.add(row);
        }
        page.add(group);
        window.add(page);
    }
}
