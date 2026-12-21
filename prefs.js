import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';
import { ExtensionPreferences } from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class NotchPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        const page = new Adw.PreferencesPage({ title: 'Notch', icon_name: 'view-grid-symbolic' });

        const display = new Adw.PreferencesGroup({
            title: 'Modules',
            description: 'Choose what appears in the notch.',
        });
        this._addSwitch(display, settings, 'show-clock', 'Show clock', 'Display the current time.');
        this._addSwitch(display, settings, 'show-date', 'Show date', 'Display the current date.');
        this._addSwitch(display, settings, 'show-media', 'Show music controls', 'Show track details and playback buttons.');
        this._addSwitch(display, settings, 'show-battery', 'Show battery', 'Display battery percentage and charging state.');
        this._addSwitch(display, settings, 'show-monitor', 'System monitor', 'Show CPU, memory, and temperature in the expanded panel.');
        this._addSwitch(display, settings, 'show-pet', 'Desktop pet', 'Put a tiny animated companion in the notch.');
        page.add(display);

        const appearance = new Adw.PreferencesGroup({
            title: 'Appearance',
            description: 'A pure-black island with subtle borders and restrained red accents.',
        });
        appearance.add(new Adw.ActionRow({
            title: 'Adaptive glass',
            subtitle: 'Light or dark surface, matching text contrast, and a restrained red accent.',
        }));
        page.add(appearance);

        const clock = new Adw.PreferencesGroup({ title: 'Clock' });
        this._addSwitch(clock, settings, 'use-12-hour', '12-hour clock', 'Use AM/PM instead of 24-hour time.');
        this._addSwitch(clock, settings, 'show-seconds', 'Show seconds', 'Display seconds in the clock.');
        page.add(clock);

        const petGroup = new Adw.PreferencesGroup({
            title: 'Your companion',
            description: 'Pick the little creature that lives in your notch.',
        });
        const petRow = new Adw.ComboRow({
            title: 'Pet',
            model: Gtk.StringList.new(['Cat', 'Fox', 'Frog', 'Bunny', 'Penguin', 'Duck', 'Slime', 'Owl', 'Axolotl', 'Dragon', 'Fish']),
        });
        const petTypes = ['cat', 'fox', 'frog', 'bunny', 'penguin', 'duck', 'slime', 'owl', 'axolotl', 'dragon', 'fish'];
        const current = settings.get_string('pet-type');
        petRow.selected = Math.max(0, petTypes.indexOf(current));
        petRow.connect('notify::selected', () => {
            const selected = petTypes[petRow.selected] ?? 'cat';
            settings.set_string('pet-type', selected);
        });
        petGroup.add(petRow);
        this._addSwitch(petGroup, settings, 'aquarium-mode', 'Aquarium mode', 'Replace the desktop pet with a glass tank and animated fish.');
        page.add(petGroup);

        const layout = new Adw.PreferencesGroup({ title: 'Layout and interaction' });
        this._addSwitch(layout, settings, 'compact-mode', 'Compact mode', 'Reduce spacing and padding.');
        const help = new Adw.ActionRow({
            title: 'Notch gestures',
            subtitle: 'Click to expand. Double-click to enlarge. Drag upward to tuck it away; click the arrow to restore.',
        });
        layout.add(help);
        page.add(layout);

        const multiMonitor = new Adw.PreferencesGroup({
            title: 'Multi Monitor Bar',
            description: 'Notch registers as a normal GNOME panel indicator, so Multi Monitor Bar can transfer it to another display.',
        });
        multiMonitor.add(new Adw.ActionRow({
            title: 'Move Notch to another monitor',
            subtitle: 'Open Multi Monitor Bar preferences → Indicator transfer, then assign “notch@jimballs5555isbetter-alt” to the target display. Its transfer feature moves Notch; it does not duplicate it on every panel.',
        }));
        page.add(multiMonitor);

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
