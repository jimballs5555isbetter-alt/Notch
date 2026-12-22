import Adw from 'gi://Adw';
import Gtk from 'gi://Gtk';
import { ExtensionPreferences } from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class LiquidGlassPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        window.title = 'Liquid Glass';
        window.default_width = 520;
        window.default_height = 420;

        const page = new Adw.PreferencesPage({
            title: 'Appearance',
            icon_name: 'applications-graphics-symbolic',
        });
        window.add(page);

        const general = new Adw.PreferencesGroup({ title: 'Glass effect' });
        page.add(general);

        const enabled = new Adw.SwitchRow({
            title: 'Enable Liquid Glass',
            subtitle: 'Apply glass styling to GNOME Shell surfaces',
        });
        settings.bind('enabled', enabled, 'active', 0);
        general.add(enabled);

        const strength = new Adw.ComboRow({
            title: 'Glass intensity',
            subtitle: 'Choose how dark and pronounced the glass surfaces appear',
            model: Gtk.StringList.new(['Soft', 'Balanced', 'Strong']),
        });
        strength.set_selected(['soft', 'balanced', 'strong'].indexOf(settings.get_string('strength')));
        strength.connect('notify::selected', () => {
            settings.set_string('strength', ['soft', 'balanced', 'strong'][strength.selected]);
        });
        general.add(strength);

        const colors = new Adw.PreferencesGroup({ title: 'Accent tint' });
        page.add(colors);
        const accent = new Adw.ComboRow({
            title: 'Glass highlight',
            subtitle: 'Choose the subtle color used for borders and highlights',
            model: Gtk.StringList.new(['Neutral', 'Red', 'Blue', 'Violet']),
        });
        accent.set_selected(['neutral', 'red', 'blue', 'violet'].indexOf(settings.get_string('accent')));
        accent.connect('notify::selected', () => {
            settings.set_string('accent', ['neutral', 'red', 'blue', 'violet'][accent.selected]);
        });
        colors.add(accent);

        const note = new Adw.PreferencesGroup({ title: 'Compatibility' });
        page.add(note);
        note.add(new Adw.ActionRow({
            title: 'Shell surfaces only',
            subtitle: 'Application windows keep their own appearance. Blur quality depends on your compositor and other extensions.',
        }));
    }
}
