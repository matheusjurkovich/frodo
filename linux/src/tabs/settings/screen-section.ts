import type St from 'gi://St';
import {Disposables} from '../../shared/disposables.js';
import {column} from '../../shared/ui/layout.js';
import {PositionPicker} from './position-picker.js';
import {Bindings, group, line, options} from './settings-rows.js';
import type {SettingsSection} from './settings-rows.types.js';
import type {ScreenSectionDependencies} from './screen-section.types.js';
import {t} from '../../shared/i18n/i18n.js';
import {MONITOR_MODES, SURFACE_STYLES} from '../../settings/schema-values.const.js';

export class ScreenSection implements SettingsSection {
    readonly actor = column('frodo-settings-section');
    readonly #disposables = new Disposables();

    constructor({settings}: ScreenSectionDependencies) {
        const bindings = new Bindings(this.#disposables, settings);
        this.actor.add_child(group(t.settings.screen.position, [this.#disposables.own(new PositionPicker(settings)).actor]));
        this.actor.add_child(this.#screen(bindings));
    }

    #screen(bindings: Bindings): St.BoxLayout {
        return group(t.settings.screen.screen, [
            line(
                t.settings.screen.monitors,
                t.settings.screen.monitorsHint,
                bindings.choice(options(MONITOR_MODES, t.settings.screen.monitorNames), 'monitors'),
            ),
            line(
                t.settings.screen.background,
                t.settings.screen.backgroundHint,
                bindings.choice(options(SURFACE_STYLES, t.settings.screen.surfaces), 'surfaceStyle'),
            ),
            bindings.toggleLine(t.settings.screen.hideTopBar, t.settings.screen.hideTopBarHint, 'hideTopBar'),
        ]);
    }

    destroy(): void {
        this.#disposables.dispose();
        this.actor.destroy();
    }
}
