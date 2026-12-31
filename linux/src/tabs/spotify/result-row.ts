import Clutter from 'gi://Clutter';
import Pango from 'gi://Pango';
import type St from 'gi://St';
import {chip, contentButton, runBusy} from '../../shared/ui/buttons.js';
import {column, label, row} from '../../shared/ui/layout.js';
import type {Component} from '../../shared/ui/lifecycle.types.js';
import {cover, setCover} from './cover.js';
import type {ResultRowData} from './result-row.types.js';
import {t} from '../../shared/i18n/i18n.js';

export class ResultRow implements Component {
    readonly actor: St.Button;
    readonly #title: St.Label;
    readonly #playing = chip(t.spotify.playing, 'accent');

    constructor(data: ResultRowData, onPlay: () => Promise<unknown>) {
        const content = row('frodo-spotify-row-content');
        const art = cover(data.round ? 'frodo-spotify-cover-round' : 'frodo-spotify-cover-small');
        setCover(art, data.imageUrl);
        const text = column('frodo-spotify-row-text');
        text.x_expand = true;
        text.y_align = Clutter.ActorAlign.CENTER;
        this.#title = label(data.title, 'frodo-spotify-row-title');
        const subtitle = label(data.subtitle, 'frodo-spotify-row-subtitle');
        for (const item of [this.#title, subtitle]) {
            item.clutter_text.ellipsize = Pango.EllipsizeMode.END;
            text.add_child(item);
        }
        subtitle.visible = data.subtitle !== '';
        const meta = label(data.meta, 'frodo-spotify-row-meta frodo-mono');
        meta.y_align = Clutter.ActorAlign.CENTER;
        meta.visible = data.meta !== '';
        this.#playing.y_align = Clutter.ActorAlign.CENTER;
        this.#playing.visible = false;
        for (const child of [art, text, this.#playing, meta]) content.add_child(child);
        this.actor = contentButton(
            'frodo-spotify-row',
            content,
            () => {
                runBusy(this.actor, onPlay);
            },
            {x_expand: true, accessible_name: data.accessibleName},
        );
    }

    set playing(value: boolean) {
        this.#playing.visible = value;
        if (value) this.actor.add_style_pseudo_class('checked');
        else this.actor.remove_style_pseudo_class('checked');
    }

    destroy(): void {
        this.actor.destroy();
    }
}
