import St from 'gi://St';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import type {FrodoSettings} from '../../settings/frodo-settings.js';
import {LANGUAGE_CHOICES} from '../../settings/schema-values.const.js';
import {Disposables} from '../../shared/disposables.js';
import {t} from '../../shared/i18n/i18n.js';
import {LANGUAGE_NAMES} from '../../shared/i18n/language.const.js';
import type {LanguageChoice} from '../../shared/i18n/language.types.js';
import type {IslandHandle} from '../../shared/island-handle.types.js';
import {contentButton} from '../../shared/ui/buttons.js';
import {frodoIcon} from '../../shared/ui/icons.js';
import {islandMenu} from '../../shared/ui/island-menu.js';
import {label, row} from '../../shared/ui/layout.js';
import type {Component} from '../../shared/ui/lifecycle.types.js';

function choiceName(choice: LanguageChoice): string {
    return choice === 'auto' ? t.settings.general.automatic : LANGUAGE_NAMES[choice];
}

export class LanguagePicker implements Component {
    readonly actor: St.Button;
    readonly #menu: PopupMenu.PopupMenu;
    readonly #disposables = new Disposables();

    constructor(island: IslandHandle, settings: FrodoSettings) {
        const text = label('', '');
        text.x_expand = true;
        const content = row('frodo-mixer-device-content');
        content.add_child(text);
        content.add_child(new St.Icon({gicon: frodoIcon('expand'), style_class: 'frodo-mixer-device-caret'}));
        this.actor = contentButton('frodo-button frodo-button-control frodo-mixer-device-button frodo-language', content, () => {
            this.#menu.removeAll();
            for (const choice of LANGUAGE_CHOICES) {
                const item = new PopupMenu.PopupMenuItem(choiceName(choice));
                item.add_style_class_name('frodo-power-item');
                item.setOrnament(choice === settings.language ? PopupMenu.Ornament.CHECK : PopupMenu.Ornament.NONE);
                item.connect('activate', () => {
                    settings.language = choice;
                });
                this.#menu.addMenuItem(item);
            }
            this.#menu.toggle();
        });
        this.#menu = islandMenu(island, this.actor, 1, this.#disposables, ['frodo-power-menu', 'frodo-language-menu']);
        const sync = (): void => {
            text.text = choiceName(settings.language);
            this.actor.accessible_name = `${t.settings.general.frodoLanguage}: ${text.text}`;
        };
        this.#disposables.add(settings.onChanged('language', sync));
        sync();
    }

    destroy(): void {
        this.#disposables.dispose();
        this.actor.destroy();
    }
}
