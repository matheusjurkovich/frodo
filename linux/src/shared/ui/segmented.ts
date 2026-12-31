import Clutter from 'gi://Clutter';
import St from 'gi://St';
import {Emitter} from '../emitter.js';
import {formatNumber} from '../format.js';
import {contentButton} from './buttons.js';
import {DISABLED_OPACITY} from './segmented.const.js';
import {label} from './layout.js';
import {SlidingIndicator} from './sliding-indicator.js';
import {Wrap} from './wrap.js';
import type {Item} from './segmented.types.js';

export class Segmented<T extends string> extends Emitter<{changed: [T]}> {
    readonly actor: St.Widget;
    readonly #items = new Map<T, Item>();
    readonly #wrap: Wrap | null = null;
    readonly #indicator: SlidingIndicator | null = null;
    #selected: T;

    constructor(options: readonly {id: T; label: string; dot?: string}[], selected: T, styleClass: string, wrap = false) {
        super();
        this.#selected = selected;
        const actorClass = `frodo-segmented ${styleClass}`.trim();
        for (const {id, label: text, dot} of options) {
            const count = label('', 'frodo-segmented-count');
            count.visible = false;
            const content = new St.BoxLayout({style_class: 'frodo-segmented-content', y_align: Clutter.ActorAlign.CENTER});
            if (dot) content.add_child(new St.Widget({style_class: `frodo-segmented-dot ${dot}`, y_align: Clutter.ActorAlign.CENTER}));
            content.add_child(new St.Label({text, y_align: Clutter.ActorAlign.CENTER}));
            content.add_child(count);
            const button = contentButton(
                'frodo-segmented-item',
                content,
                () => {
                    this.#select(id);
                },
                {checked: id === selected, y_align: Clutter.ActorAlign.CENTER, accessible_name: text},
            );
            this.#items.set(id, {button, count, text});
        }
        const buttons = [...this.#items.values()].map(({button}) => button);
        if (wrap) {
            this.#wrap = new Wrap(actorClass, buttons);
            this.actor = this.#wrap.actor;
            return;
        }
        const row = new St.BoxLayout({y_align: Clutter.ActorAlign.CENTER});
        for (const button of buttons) row.add_child(button);
        this.#indicator = new SlidingIndicator('frodo-segmented-indicator', row, () => this.#items.get(this.#selected)?.button ?? null);
        this.actor = new St.Widget({style_class: actorClass, layout_manager: new Clutter.BinLayout(), y_align: Clutter.ActorAlign.CENTER});
        this.actor.add_child(this.#indicator.actor);
        this.actor.add_child(row);
    }

    setCounts(counts: Partial<Record<T, number>>): void {
        for (const [id, {button, count, text}] of this.#items) {
            const value = counts[id];
            count.visible = typeof value === 'number';
            count.text = typeof value === 'number' ? formatNumber(value) : '';
            button.accessible_name = typeof value === 'number' ? `${text}, ${count.text}` : text;
        }
        this.#wrap?.reflow();
    }

    set enabled(enabled: boolean) {
        for (const {button} of this.#items.values()) button.set({reactive: enabled, can_focus: enabled});
        this.actor.opacity = enabled ? 255 : DISABLED_OPACITY;
    }

    set selected(id: T) {
        if (id === this.#selected) return;
        this.#selected = id;
        for (const [item, {button}] of this.#items) button.checked = item === id;
        this.#indicator?.place(true);
    }

    #select(id: T): void {
        if (id === this.#selected) return;
        this.selected = id;
        this.emit('changed', id);
    }

    destroy(): void {
        this.clearListeners();
        this.actor.destroy();
    }
}
