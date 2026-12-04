import Clutter from 'gi://Clutter';
import Pango from 'gi://Pango';
import St from 'gi://St';
import {Slider} from 'resource:///org/gnome/shell/ui/slider.js';
import {formatDuration} from '../../features/spotify/spotify.js';
import type {SpotifyService} from '../../features/spotify/spotify-service.js';
import {Disposables} from '../../shared/disposables.js';
import {Timer} from '../../shared/timer.js';
import {iconButton} from '../../shared/ui/buttons.js';
import {card, cardTitle} from '../../shared/ui/card.js';
import {frodoIcon} from '../../shared/ui/icons.js';
import type {FrodoIconName} from '../../shared/ui/icons.types.js';
import {column, label, row} from '../../shared/ui/layout.js';
import type {Component} from '../../shared/ui/lifecycle.types.js';
import {SegmentBar} from '../../shared/ui/segment-bar.js';
import {cover, setCover} from './cover.js';
import {NEXT_REPEAT, REPEAT_NAMES, SHUFFLE_NAMES} from './now-playing-card.const.js';
import type {NowPlayingDependencies} from './now-playing-card.types.js';
import {NOTHING_PLAYING, STARTING_PLAYER, TICK_SECONDS, VOLUME_DELAY_MS} from './spotify-page.const.js';

function setIcon(button: St.Button, name: FrodoIconName): void {
    const icon = button.child;
    if (icon instanceof St.Icon) icon.gicon = frodoIcon(name);
}

function setOn(button: St.Button, on: boolean): void {
    if (on) button.add_style_class_name('frodo-spotify-toggle-on');
    else button.remove_style_class_name('frodo-spotify-toggle-on');
}

export class NowPlayingCard implements Component {
    readonly actor = card('frodo-spotify-now');
    readonly #spotify: SpotifyService;
    readonly #starting: () => boolean;
    readonly #disposables = new Disposables();
    readonly #tick = this.#disposables.own(new Timer());
    readonly #volumeTimer = this.#disposables.own(new Timer());
    readonly #cover = cover('frodo-spotify-cover-large');
    readonly #title = label('', 'frodo-spotify-now-title');
    readonly #subtitle = label('', 'frodo-spotify-row-subtitle');
    readonly #from = label('', 'frodo-spotify-row-subtitle');
    readonly #empty = label(NOTHING_PLAYING, 'frodo-spotify-row-subtitle');
    readonly #elapsed = label('', 'frodo-media-time frodo-mono');
    readonly #total = label('', 'frodo-media-time frodo-mono');
    readonly #bar = new SegmentBar();
    readonly #progress = row('frodo-media-progress');
    readonly #shuffle: St.Button;
    readonly #playPause: St.Button;
    readonly #repeat: St.Button;
    readonly #controls = row('frodo-spotify-controls');
    readonly #volumeRow = row('frodo-spotify-volume');
    readonly #slider = new Slider(0);
    readonly #volumeValue = label('', 'frodo-mixer-value frodo-mono');
    readonly #sliderId: number;
    #progressMs: number | null = null;
    #syncedAt = 0;

    constructor({spotify, starting}: NowPlayingDependencies) {
        this.#spotify = spotify;
        this.#starting = starting;
        const top = row('frodo-spotify-now-top');
        const text = column('frodo-spotify-row-text');
        text.x_expand = true;
        text.y_align = Clutter.ActorAlign.CENTER;
        for (const item of [this.#title, this.#subtitle, this.#from, this.#empty]) {
            item.clutter_text.ellipsize = Pango.EllipsizeMode.END;
            text.add_child(item);
        }
        top.add_child(this.#cover);
        top.add_child(text);

        this.#bar.actor.set({x_expand: true, y_align: Clutter.ActorAlign.CENTER});
        for (const child of [this.#elapsed, this.#bar.actor, this.#total]) this.#progress.add_child(child);

        this.#shuffle = iconButton(
            frodoIcon('shuffle'),
            SHUFFLE_NAMES.off,
            () => {
                void spotify.setShuffle(!(spotify.player?.shuffle ?? false));
            },
            'ghost',
            36,
        );
        const previous = iconButton(
            frodoIcon('previous'),
            'Faixa anterior',
            () => {
                void spotify.previous();
            },
            'ghost',
            40,
        );
        this.#playPause = iconButton(
            frodoIcon('play'),
            'Tocar',
            () => {
                if (spotify.player?.playing) void spotify.pause();
                else void spotify.resume();
            },
            'light',
            48,
        );
        const next = iconButton(
            frodoIcon('next'),
            'Próxima faixa',
            () => {
                void spotify.next();
            },
            'ghost',
            40,
        );
        this.#repeat = iconButton(
            frodoIcon('repeat'),
            REPEAT_NAMES.off,
            () => {
                void spotify.setRepeat(NEXT_REPEAT[spotify.player?.repeat ?? 'off']);
            },
            'ghost',
            36,
        );
        this.#controls.x_align = Clutter.ActorAlign.CENTER;
        for (const child of [this.#shuffle, previous, this.#playPause, next, this.#repeat]) this.#controls.add_child(child);

        this.#slider.x_expand = true;
        this.#slider.y_align = Clutter.ActorAlign.CENTER;
        this.#slider.accessible_name = 'Volume do Spotify';
        this.#sliderId = this.#slider.connect('notify::value', () => {
            const percent = Math.round(this.#slider.value * 100);
            this.#volumeValue.text = `${String(percent)}%`;
            this.#volumeTimer.once(VOLUME_DELAY_MS, () => {
                void spotify.setVolume(percent);
            });
        });
        const volumeIcon = new St.Icon({gicon: frodoIcon('volume'), style_class: 'frodo-spotify-volume-icon'});
        volumeIcon.y_align = Clutter.ActorAlign.CENTER;
        for (const child of [volumeIcon, this.#slider, this.#volumeValue]) this.#volumeRow.add_child(child);

        for (const child of [cardTitle('Tocando agora'), top, this.#progress, this.#controls, this.#volumeRow]) this.actor.add_child(child);
    }

    start(): void {
        this.sync();
        this.#tick.every(TICK_SECONDS, () => {
            this.#renderProgress();
        });
    }

    stop(): void {
        this.#tick.stop();
    }

    sync(): void {
        const player = this.#spotify.player;
        const item = player?.item ?? null;
        const starting = this.#starting();
        this.#title.text = item?.title ?? '';
        this.#title.visible = item !== null;
        this.#subtitle.text = item?.subtitle ?? '';
        this.#subtitle.visible = item !== null && item.subtitle !== '';
        this.#from.text = starting ? STARTING_PLAYER : (player?.device?.name ?? '');
        this.#from.visible = starting || (item !== null && this.#from.text !== '');
        this.#empty.visible = item === null && !starting;
        setCover(this.#cover, item?.imageUrl ?? null);

        const playing = player?.playing ?? false;
        setIcon(this.#playPause, playing ? 'pause' : 'play');
        this.#playPause.accessible_name = playing ? 'Pausar' : 'Tocar';
        const shuffle = player?.shuffle ?? false;
        setOn(this.#shuffle, shuffle);
        this.#shuffle.accessible_name = shuffle ? SHUFFLE_NAMES.on : SHUFFLE_NAMES.off;
        const repeat = player?.repeat ?? 'off';
        setIcon(this.#repeat, repeat === 'track' ? 'repeat-once' : 'repeat');
        setOn(this.#repeat, repeat !== 'off');
        this.#repeat.accessible_name = REPEAT_NAMES[repeat];
        this.#controls.visible = player !== null;

        const volume = player?.device?.volume ?? null;
        this.#volumeRow.visible = volume !== null;
        if (volume !== null && !this.#volumeTimer.active) {
            this.#slider.block_signal_handler(this.#sliderId);
            this.#slider.value = volume / 100;
            this.#slider.unblock_signal_handler(this.#sliderId);
            this.#volumeValue.text = `${String(volume)}%`;
        }

        this.#progressMs = player?.progressMs ?? null;
        this.#syncedAt = Date.now();
        this.#renderProgress();
    }

    #renderProgress(): void {
        const player = this.#spotify.player;
        const length = player?.item?.durationMs ?? null;
        const base = this.#progressMs;
        this.#progress.visible = length !== null && base !== null;
        if (length === null || base === null) return;
        const position = Math.min(length, base + (player?.playing ? Date.now() - this.#syncedAt : 0));
        this.#bar.segments = [{fraction: position / length, styleClass: 'frodo-media-fill'}];
        this.#elapsed.text = formatDuration(position);
        this.#total.text = formatDuration(length);
    }

    destroy(): void {
        this.#disposables.dispose();
        this.actor.destroy();
    }
}
