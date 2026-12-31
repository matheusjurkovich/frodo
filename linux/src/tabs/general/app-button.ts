import Clutter from 'gi://Clutter';
import type Shell from 'gi://Shell';
import St from 'gi://St';
import {chip, contentButton, iconButton, runBusy} from '../../shared/ui/buttons.js';
import {frodoIcon} from '../../shared/ui/icons.js';
import {column, label} from '../../shared/ui/layout.js';
import type {Component} from '../../shared/ui/lifecycle.types.js';
import {ICON_SIZE, BADGE_OFFSET_X, BADGE_OFFSET_Y} from './apps-card.const.js';
import type {AppButtonActions} from './app-button.types.js';
import {t} from '../../shared/i18n/i18n.js';

export class AppButton implements Component {
    readonly actor: St.Button;
    readonly #app: Shell.App;
    readonly #badge = chip('', 'counter');
    readonly #close: St.Button;
    readonly #windowsId: number;

    constructor(app: Shell.App, {activate, close}: AppButtonActions) {
        this.#app = app;
        const icon = new St.Widget({
            style_class: 'frodo-app-icon',
            layout_manager: new Clutter.BinLayout(),
            x_align: Clutter.ActorAlign.CENTER,
        });
        const texture = app.create_icon_texture(ICON_SIZE);
        texture.set({x_align: Clutter.ActorAlign.CENTER, y_align: Clutter.ActorAlign.CENTER});
        icon.add_child(texture);
        this.#badge.set({
            x_align: Clutter.ActorAlign.END,
            y_align: Clutter.ActorAlign.START,
            translation_x: BADGE_OFFSET_X,
            translation_y: BADGE_OFFSET_Y,
        });
        icon.add_child(this.#badge);
        this.#close = iconButton(
            frodoIcon('close'),
            t.general.closeApp(app.get_name()),
            () => {
                runBusy(this.#close, close);
            },
            'control',
            24,
        );
        this.#close.add_style_class_name('frodo-app-close');
        this.#close.set({
            x_expand: true,
            y_expand: true,
            x_align: Clutter.ActorAlign.END,
            y_align: Clutter.ActorAlign.START,
            visible: false,
        });

        const content = column('frodo-app-content');
        content.set({x_expand: true, y_expand: true, x_align: Clutter.ActorAlign.CENTER, y_align: Clutter.ActorAlign.CENTER});
        content.add_child(icon);
        const caption = label(app.get_name(), 'frodo-app-label');
        caption.x_align = Clutter.ActorAlign.CENTER;
        content.add_child(caption);
        const tile = new St.Widget({layout_manager: new Clutter.BinLayout(), x_expand: true, y_expand: true});
        tile.add_child(content);
        tile.add_child(this.#close);
        this.actor = contentButton('frodo-app', tile, activate, {x_expand: true, y_expand: false});
        const reveal = (): void => {
            this.#close.visible =
                this.actor.hover ||
                this.actor.has_key_focus() ||
                this.#close.has_key_focus() ||
                this.#close.has_style_class_name('frodo-button-busy');
        };
        this.actor.connect('notify::hover', reveal);
        for (const actor of [this.actor, this.#close]) {
            actor.connect('key-focus-in', reveal);
            actor.connect('key-focus-out', reveal);
        }
        this.#windowsId = app.connect('windows-changed', () => {
            this.#sync();
        });
        this.#sync();
    }

    #sync(): void {
        const windows = this.#app.get_n_windows();
        const name = this.#app.get_name();
        this.#badge.text = String(windows);
        this.#badge.visible = windows > 1;
        this.actor.accessible_name = windows > 1 ? t.general.appWindows(name, windows) : name;
    }

    destroy(): void {
        this.#app.disconnect(this.#windowsId);
        this.actor.destroy();
    }
}
