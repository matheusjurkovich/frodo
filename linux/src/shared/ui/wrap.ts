import Clutter from 'gi://Clutter';
import St from 'gi://St';
import {allocatedWidth} from './layout.js';
import type {Component} from './lifecycle.types.js';
import {beforeNextFrame} from './next-frame.js';
import {WRAP_SPACING} from './wrap.const.js';

function rowBox(): St.BoxLayout {
    return new St.BoxLayout({style_class: 'frodo-wrap-row', x_expand: true});
}

export class Wrap implements Component {
    readonly actor: St.BoxLayout;
    #items: readonly Clutter.Actor[];
    #rows: readonly number[];

    constructor(styleClass: string, items: readonly Clutter.Actor[]) {
        this.actor = new St.BoxLayout({style_class: `frodo-wrap ${styleClass}`, orientation: Clutter.Orientation.VERTICAL, x_expand: true});
        this.#items = items;
        this.#rows = [];
        this.#apply([items.length]);
        const queueReflow = beforeNextFrame(this.actor, () => {
            this.reflow();
        });
        this.actor.connect('notify::width', queueReflow);
    }

    setItems(items: readonly Clutter.Actor[]): void {
        this.#items = items;
        this.#rows = [];
        if (this.actor.mapped) this.reflow();
        else this.#apply([items.length]);
    }

    reflow(): void {
        if (!this.actor.mapped) return;
        const width = allocatedWidth(this.actor);
        const rows: number[] = [];
        let used = 0;
        let size = 0;
        for (const item of this.#items) {
            const [, natural] = item.get_preferred_width(-1);
            if (size > 0 && width > 0 && used + WRAP_SPACING + natural > width) {
                rows.push(size);
                size = 0;
            }
            used = size === 0 ? natural : used + WRAP_SPACING + natural;
            size++;
        }
        if (size > 0) rows.push(size);
        if (rows.join() === this.#rows.join()) return;
        this.#apply(rows);
    }

    destroy(): void {
        this.actor.destroy();
    }

    #apply(rows: readonly number[]): void {
        this.#rows = rows;
        for (const item of this.#items) item.get_parent()?.remove_child(item);
        this.actor.destroy_all_children();
        let next = 0;
        for (const count of rows) {
            const line = rowBox();
            for (const item of this.#items.slice(next, next + count)) line.add_child(item);
            next += count;
            this.actor.add_child(line);
        }
    }
}
