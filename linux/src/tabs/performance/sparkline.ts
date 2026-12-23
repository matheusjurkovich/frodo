import Clutter from 'gi://Clutter';
import St from 'gi://St';
import type {Component} from '../../shared/ui/lifecycle.types.js';
import {sparkBars} from './spark-bars.js';
import {HISTORY_SLOTS, MIN_BAR_HEIGHT} from './sparkline.const.js';

export class Sparkline implements Component {
    readonly actor = new St.BoxLayout({style_class: 'frodo-perf-spark', x_expand: true});
    readonly #bars: St.Widget[] = [];
    readonly #heights: number[] = [];

    constructor() {
        for (let index = 0; index < HISTORY_SLOTS; index++) {
            const bar = new St.Widget({style_class: 'frodo-perf-spark-bar', x_expand: true, y_align: Clutter.ActorAlign.END});
            bar.height = MIN_BAR_HEIGHT;
            this.#heights.push(MIN_BAR_HEIGHT);
            bar.opacity = 0;
            this.#bars.push(bar);
            this.actor.add_child(bar);
        }
    }

    set values(history: readonly number[]) {
        sparkBars(history).forEach(({height, opacity}, index) => {
            const bar = this.#bars[index];
            if (!bar) return;
            bar.opacity = opacity;
            if (this.#heights[index] === height) return;
            this.#heights[index] = height;
            bar.height = height;
        });
    }

    destroy(): void {
        this.actor.destroy();
    }
}
