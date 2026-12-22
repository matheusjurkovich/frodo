import Clutter from 'gi://Clutter';
import St from 'gi://St';
import type {Share} from '../../shared/consumption.types.js';
import {percentLabel} from '../../shared/format.js';
import {label, row} from '../../shared/ui/layout.js';
import {Wrap} from '../../shared/ui/wrap.js';

class LegendItem {
    readonly actor = row('frodo-legend-item');
    readonly #swatch = new St.Widget({y_align: Clutter.ActorAlign.CENTER});
    readonly #name = label('', 'frodo-legend-name');
    readonly #percent = label('', 'frodo-legend-percent');

    constructor() {
        this.actor.x_expand = false;
        for (const child of [this.#swatch, this.#name, this.#percent]) this.actor.add_child(child);
    }

    show({name, label: text, fraction}: Share): void {
        this.#swatch.style_class = `frodo-legend-swatch frodo-model-${name.toLowerCase()}`;
        this.#name.text = text;
        this.#percent.text = percentLabel(fraction * 100);
    }
}

export class ConsumptionLegend {
    readonly #wrap = new Wrap('', []);
    readonly actor = this.#wrap.actor;
    readonly #items: LegendItem[] = [];

    show(models: readonly Share[]): void {
        while (this.#items.length < models.length) this.#items.push(new LegendItem());
        for (const extra of this.#items.splice(models.length)) extra.actor.destroy();
        models.forEach((model, index) => this.#items[index]?.show(model));
        this.#wrap.setItems(this.#items.map(({actor}) => actor));
    }
}
