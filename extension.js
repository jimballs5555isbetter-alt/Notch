import Gio from 'gi://Gio';
import St from 'gi://St';
import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

export default class LiquidGlassExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._stylesheet = this.path + '/stylesheet.css';
        this._theme = St.ThemeContext.get_for_stage(global.stage);
        this._cssFile = Gio.File.new_for_path(this._stylesheet);

        try {
            this._theme.get_theme().load_stylesheet(this._cssFile);
        } catch (error) {
            console.error(`[Liquid Glass] Could not load stylesheet: ${error}`);
        }

        this._applyClasses();
        this._settingsChangedId = this._settings.connect('changed', () => this._applyClasses());
    }

    _applyClasses() {
        const actor = Main.layoutManager.uiGroup;
        actor.remove_style_class_name('liquid-glass-enabled');
        actor.remove_style_class_name('liquid-glass-soft');
        actor.remove_style_class_name('liquid-glass-balanced');
        actor.remove_style_class_name('liquid-glass-strong');
        for (const accent of ['neutral', 'red', 'blue', 'violet'])
            actor.remove_style_class_name(`liquid-glass-${accent}`);

        if (!this._settings.get_boolean('enabled'))
            return;

        actor.add_style_class_name('liquid-glass-enabled');
        const strength = this._settings.get_string('strength');
        actor.add_style_class_name(`liquid-glass-${strength}`);
        const accent = this._settings.get_string('accent');
        actor.add_style_class_name(`liquid-glass-${accent}`);
    }

    disable() {
        if (this._settingsChangedId) {
            this._settings.disconnect(this._settingsChangedId);
            this._settingsChangedId = null;
        }

        const actor = Main.layoutManager.uiGroup;
        for (const name of [
            'liquid-glass-enabled', 'liquid-glass-soft',
            'liquid-glass-balanced', 'liquid-glass-strong',
            'liquid-glass-neutral', 'liquid-glass-red',
            'liquid-glass-blue', 'liquid-glass-violet',
        ])
            actor.remove_style_class_name(name);

        if (this._theme && this._cssFile) {
            try {
                this._theme.get_theme().unload_stylesheet(this._cssFile);
            } catch (error) {
                console.error(`[Liquid Glass] Could not unload stylesheet: ${error}`);
            }
        }

        this._settings = null;
        this._theme = null;
        this._cssFile = null;
    }
}
