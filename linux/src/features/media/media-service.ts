import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import {loadInterfaceXML} from 'resource:///org/gnome/shell/misc/fileUtils.js';
import {parseMetadata, pickPlayer} from './media.js';
import {Emitter} from '../../shared/emitter.js';
import {PLAYER_INTERFACE, PLAYER_PATH, BUS_NAME, BUS_PATH, PLAYER_PREFIX} from './media-service.const.js';
import type {PlayerApp, PlayerControls, MediaTrack} from './media-service.types.js';
import {logUnlessCancelled} from '../../shared/log.js';

Gio._promisify(Gio.DBusConnection.prototype, 'call', 'call_finish');

const PlayerAppProxy = Gio.DBusProxy.makeProxyWrapper<PlayerApp>(loadInterfaceXML('org.mpris.MediaPlayer2'));

const PlayerControlsProxy = Gio.DBusProxy.makeProxyWrapper<PlayerControls>(loadInterfaceXML(PLAYER_INTERFACE));

class Player {
    readonly #cancellable = new Gio.Cancellable();
    readonly #app: PlayerApp & Gio.DBusProxy;
    readonly #controls: PlayerControls & Gio.DBusProxy;
    #signalId = 0;
    #ready = false;

    constructor(
        readonly name: string,
        bus: Gio.DBusConnection,
        onChange: () => void,
    ) {
        this.#app = PlayerAppProxy(
            bus,
            name,
            PLAYER_PATH,
            () => {
                if (!this.#cancellable.is_cancelled()) onChange();
            },
            this.#cancellable,
        );
        this.#controls = PlayerControlsProxy(
            bus,
            name,
            PLAYER_PATH,
            (_proxy, error) => {
                if (this.#cancellable.is_cancelled() || error) return;
                this.#signalId = this.#controls.connect('g-properties-changed', onChange);
                this.#ready = true;
                onChange();
            },
            this.#cancellable,
        );
    }

    get ready(): boolean {
        return this.#ready;
    }

    get playing(): boolean {
        return this.#controls.PlaybackStatus === 'Playing';
    }

    get title(): string {
        return this.track().title;
    }

    track(): MediaTrack {
        const metadata: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(this.#controls.Metadata ?? {})) metadata[key] = value.deepUnpack();
        return {
            ...parseMetadata(metadata),
            app: this.#app.Identity ?? '',
            playing: this.playing,
            canPrevious: this.#controls.CanGoPrevious === true,
            canNext: this.#controls.CanGoNext === true,
        };
    }

    playPause(): void {
        this.#controls.PlayPauseAsync().catch(() => undefined);
    }

    next(): void {
        this.#controls.NextAsync().catch(() => undefined);
    }

    previous(): void {
        this.#controls.PreviousAsync().catch(() => undefined);
    }

    destroy(): void {
        this.#cancellable.cancel();
        if (this.#signalId) this.#controls.disconnect(this.#signalId);
    }
}

export class MediaService extends Emitter<{changed: []}> {
    readonly #bus: Gio.DBusConnection;
    readonly #cancellable = new Gio.Cancellable();
    readonly #players = new Map<string, Player>();
    readonly #subscription: number;

    constructor(bus = Gio.DBus.session) {
        super();
        this.#bus = bus;
        this.#subscription = bus.signal_subscribe(
            BUS_NAME,
            BUS_NAME,
            'NameOwnerChanged',
            BUS_PATH,
            PLAYER_PREFIX.slice(0, -1),
            Gio.DBusSignalFlags.MATCH_ARG0_NAMESPACE,
            (_connection, _sender, _path, _interface, _signal, parameters) => {
                const [name, , owner] = parameters.deepUnpack<[string, string, string]>();
                this.#remove(name);
                if (owner) this.#add(name);
            },
        );
        void this.#discover();
    }

    get current(): MediaTrack | null {
        return this.#currentPlayer()?.track() ?? null;
    }

    playPause(): void {
        this.#currentPlayer()?.playPause();
    }

    next(): void {
        this.#currentPlayer()?.next();
    }

    previous(): void {
        this.#currentPlayer()?.previous();
    }

    async position(): Promise<number | null> {
        const player = this.#currentPlayer();
        if (!player) return null;
        try {
            const reply = await this.#bus.call(
                player.name,
                PLAYER_PATH,
                'org.freedesktop.DBus.Properties',
                'Get',
                new GLib.Variant('(ss)', [PLAYER_INTERFACE, 'Position']),
                new GLib.VariantType('(v)'),
                Gio.DBusCallFlags.NONE,
                -1,
                this.#cancellable,
            );
            const [value] = reply.deepUnpack<[GLib.Variant]>();
            const position = value.deepUnpack();
            return typeof position === 'number' ? position : null;
        } catch {
            return null;
        }
    }

    #currentPlayer(): Player | null {
        return pickPlayer([...this.#players.values()].filter(player => player.ready));
    }

    async #discover(): Promise<void> {
        try {
            const reply = await this.#bus.call(
                BUS_NAME,
                BUS_PATH,
                BUS_NAME,
                'ListNames',
                null,
                new GLib.VariantType('(as)'),
                Gio.DBusCallFlags.NONE,
                -1,
                this.#cancellable,
            );
            if (this.#cancellable.is_cancelled()) return;
            const [names] = reply.deepUnpack<[string[]]>();
            for (const name of names) if (name.startsWith(PLAYER_PREFIX)) this.#add(name);
        } catch (error) {
            logUnlessCancelled(error, this.#cancellable);
        }
    }

    #add(name: string): void {
        if (this.#cancellable.is_cancelled() || !name.startsWith(PLAYER_PREFIX) || this.#players.has(name)) return;
        this.#players.set(
            name,
            new Player(name, this.#bus, () => {
                this.emit('changed');
            }),
        );
    }

    #remove(name: string): void {
        const player = this.#players.get(name);
        if (!player) return;
        this.#players.delete(name);
        player.destroy();
        this.emit('changed');
    }

    destroy(): void {
        this.#cancellable.cancel();
        this.#bus.signal_unsubscribe(this.#subscription);
        for (const player of this.#players.values()) player.destroy();
        this.#players.clear();
        this.clearListeners();
    }
}
