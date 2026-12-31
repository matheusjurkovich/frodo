import Clutter from 'gi://Clutter';
import St from 'gi://St';
import {Disposables} from '../disposables.js';
import {column, row} from './layout.js';
import {whileMapped} from './lifecycle.js';
import type {Component} from './lifecycle.types.js';
import {paced} from './motion-scale.js';
import {PULSE_MS, PULSE_OPACITY} from './skeleton.const.js';
import {t} from '../i18n/i18n.js';

function block(styleClass: string): St.Widget {
    return new St.Widget({
        style_class: `frodo-skeleton-block ${styleClass}`,
        x_align: Clutter.ActorAlign.START,
        y_align: Clutter.ActorAlign.CENTER,
    });
}

export class Skeleton implements Component {
    readonly actor = column('frodo-skeleton');
    readonly #disposables = new Disposables();

    constructor(rows: number, rowClass: string) {
        this.actor.accessible_name = t.common.loading;
        for (let index = 0; index < rows; index++) {
            const line = row(`frodo-skeleton-row ${rowClass}`);
            const text = column('frodo-skeleton-text');
            text.y_align = Clutter.ActorAlign.CENTER;
            text.add_child(block('frodo-skeleton-line'));
            text.add_child(block('frodo-skeleton-line frodo-skeleton-line-short'));
            line.add_child(block('frodo-skeleton-badge'));
            line.add_child(text);
            this.actor.add_child(line);
        }
        this.#disposables.add(
            whileMapped(
                this.actor,
                () => {
                    this.actor.ease(
                        paced({
                            opacity: PULSE_OPACITY,
                            duration: PULSE_MS,
                            mode: Clutter.AnimationMode.EASE_IN_OUT_SINE,
                            repeatCount: -1,
                            autoReverse: true,
                        }),
                    );
                },
                () => {
                    this.actor.remove_transition('opacity');
                    this.actor.opacity = 255;
                },
            ),
        );
    }

    destroy(): void {
        this.#disposables.dispose();
        this.actor.destroy();
    }
}
