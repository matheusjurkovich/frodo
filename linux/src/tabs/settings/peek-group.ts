import type St from 'gi://St';
import type {FrodoSettings} from '../../settings/frodo-settings.js';
import {Disposables} from '../../shared/disposables.js';
import {formatClock} from '../../shared/format.js';
import {nextPeek} from '../../shared/peek.js';
import {wrappedLabel} from '../../shared/ui/layout.js';
import type {Component} from '../../shared/ui/lifecycle.types.js';
import {Bindings, group, line, numberOptions} from './settings-rows.js';
import {t} from '../../shared/i18n/i18n.js';
import {PEEK_EVERY_MINUTES, PEEK_SECONDS} from '../../settings/schema-values.const.js';

export class PeekGroup implements Component {
    readonly actor: St.BoxLayout;
    readonly #settings: FrodoSettings;
    readonly #disposables = new Disposables();

    constructor(settings: FrodoSettings) {
        this.#settings = settings;
        const bindings = new Bindings(this.#disposables, settings);
        const every = bindings.numbers(numberOptions(PEEK_EVERY_MINUTES, t.format.minutes), 'peekEveryMinutes');
        const lasts = bindings.numbers(numberOptions(PEEK_SECONDS, t.format.seconds), 'peekSeconds');
        this.actor = group(t.settings.pill.fullScreen, [
            bindings.toggleLine(t.settings.pill.peek, t.settings.pill.peekHint, 'peekClock'),
            line(t.settings.pill.peekEvery, null, every.actor),
            line(t.settings.pill.peekFor, null, lasts.actor),
        ]);
        const hint = wrappedLabel('', 'frodo-settings-hint');
        this.actor.add_child(hint);
        const refresh = (): void => {
            const on = settings.peekClock;
            for (const control of [every, lasts]) control.enabled = on;
            if (!this.actor.mapped) return;
            hint.text = on ? this.#nextText() : t.settings.pill.peekOff;
        };
        bindings.add(refresh, ['peek-clock', 'peek-every-minutes', 'peek-seconds']);
        this.#disposables.signal(this.actor, this.actor.connect('notify::mapped', refresh));
    }

    #nextText(): string {
        const settings = this.#settings;
        const next = formatClock(nextPeek(new Date(), settings.peekEveryMinutes));
        return t.settings.pill.nextPeek(next, t.format.seconds(settings.peekSeconds));
    }

    destroy(): void {
        this.#disposables.dispose();
        this.actor.destroy();
    }
}
