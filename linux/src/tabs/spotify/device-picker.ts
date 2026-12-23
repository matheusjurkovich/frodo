import Clutter from 'gi://Clutter';
import Pango from 'gi://Pango';
import St from 'gi://St';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import {Disposables} from '../../shared/disposables.js';
import type {IslandHandle} from '../../shared/island-handle.types.js';
import {contentButton} from '../../shared/ui/buttons.js';
import {card} from '../../shared/ui/card.js';
import {frodoIcon} from '../../shared/ui/icons.js';
import {islandMenu} from '../../shared/ui/island-menu.js';
import {column, label, row} from '../../shared/ui/layout.js';
import type {Component} from '../../shared/ui/lifecycle.types.js';
import type {DeviceHeading} from './device-heading.types.js';
import type {DeviceChoice} from './device-picker.types.js';

export class DevicePicker implements Component {
    readonly actor = card('frodo-spotify-devices');
    readonly #button: St.Button;
    readonly #title = label('', 'frodo-card-title');
    readonly #name = label('', 'frodo-spotify-row-title');
    readonly #menu: PopupMenu.PopupMenu;
    readonly #disposables = new Disposables();

    constructor(island: IslandHandle, choices: () => DeviceChoice[], choose: (choice: DeviceChoice) => void) {
        this.#name.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        const content = row('frodo-spotify-row-content');
        const icon = new St.Bin({
            style_class: 'frodo-tile-neutral',
            child: new St.Icon({gicon: frodoIcon('monitor')}),
            y_align: Clutter.ActorAlign.CENTER,
        });
        const text = column('frodo-spotify-row-text');
        text.x_expand = true;
        text.add_child(this.#title);
        text.add_child(this.#name);
        const caret = new St.Icon({gicon: frodoIcon('expand'), style_class: 'frodo-mixer-device-caret'});
        caret.y_align = Clutter.ActorAlign.CENTER;
        for (const child of [icon, text, caret]) content.add_child(child);
        this.#button = contentButton(
            'frodo-spotify-row',
            content,
            () => {
                this.#menu.removeAll();
                for (const choice of choices()) {
                    const item = new PopupMenu.PopupMenuItem(`${choice.name} · ${choice.subtitle}`);
                    item.add_style_class_name('frodo-power-item');
                    item.setOrnament(choice.active ? PopupMenu.Ornament.CHECK : PopupMenu.Ornament.NONE);
                    item.connect('activate', () => {
                        choose(choice);
                    });
                    this.#menu.addMenuItem(item);
                }
                this.#menu.toggle();
            },
            {x_expand: true},
        );
        this.actor.add_child(this.#button);
        this.#menu = islandMenu(island, this.#button, 1, this.#disposables, ['frodo-power-menu', 'frodo-mixer-device-menu']);
    }

    show({title, name}: DeviceHeading): void {
        this.#title.text = title;
        this.#name.text = name;
        this.#button.accessible_name = `${title} ${name}`;
    }

    destroy(): void {
        this.#disposables.dispose();
        this.actor.destroy();
    }
}
