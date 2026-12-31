import {percentLabel} from '../shared/format.js';
import Clutter from 'gi://Clutter';
import St from 'gi://St';
import type {AiProvider} from '../shared/ai-provider.types.js';
import {dimLabel} from '../shared/ui/layout.js';
import type {Component} from '../shared/ui/lifecycle.types.js';
import {ProgressRing} from '../shared/ui/progress-ring.js';
import {quotaSuffix} from './closed-items.js';
import type {QuotaItem} from './closed-items.types.js';
import {quotaAccessibleName, quotaValueClass} from './quota-reading.js';
import type {UsageReading} from './quota-reading.types.js';
import {t} from '../shared/i18n/i18n.js';

export class UsageSegment implements Component {
    readonly actor = new St.BoxLayout({style_class: 'frodo-claude', y_align: Clutter.ActorAlign.CENTER});
    readonly #ring = new ProgressRing();
    readonly #value = dimLabel('—');
    readonly #item: QuotaItem;

    constructor(provider: AiProvider, item: QuotaItem) {
        this.#item = item;
        this.#ring.actor.add_style_class_name(`frodo-provider-${provider}`);
        this.actor.add_child(this.#ring.actor);
        this.actor.add_child(this.#value);
    }

    setReading(reading: UsageReading | null): void {
        if (!reading) {
            this.#ring.percent = 0;
            this.#value.text = '—';
            this.#value.style_class = quotaValueClass(null);
            this.actor.accessible_name = t.pill.noReading(t.pill.quotaNames[this.#item]);
            return;
        }
        this.#ring.level = reading.level;
        this.#ring.percent = reading.percent;
        this.#value.text = `${percentLabel(reading.percent)}${quotaSuffix(this.#item)}`;
        this.#value.style_class = quotaValueClass(reading.level);
        this.actor.accessible_name = quotaAccessibleName(this.#item, reading);
    }

    destroy(): void {
        this.actor.destroy();
    }
}
