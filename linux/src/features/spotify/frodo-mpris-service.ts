import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import {Disposables} from '../../shared/disposables.js';
import {mprisMetadata, mprisPosition, mprisStatus} from './spotify.js';
import {MPRIS_IDENTITY, MPRIS_NAME, MPRIS_PATH, PLAYER_XML, ROOT_XML} from './frodo-mpris-service.const.js';
import type {FrodoMprisDependencies} from './frodo-mpris-service.types.js';
import type {PlayerState} from './spotify.types.js';

export class FrodoMpris {
    readonly #deps: FrodoMprisDependencies;
    readonly #bus: Gio.DBusConnection;
    readonly #now: () => number;
    readonly #disposables = new Disposables();
    #root: Gio.DBusExportedObject | null = null;
    #player: Gio.DBusExportedObject | null = null;
    #nameId = 0;
    #release: (() => void) | null = null;
    #status = '';
    #trackId = '';
    #seen: PlayerState | null = null;
    #seenAt = 0;

    constructor(deps: FrodoMprisDependencies) {
        this.#deps = deps;
        this.#bus = deps.bus ?? Gio.DBus.session;
        this.#now = deps.now ?? Date.now;
        this.#disposables.add(
            deps.soloist.on('changed', () => {
                this.#sync();
            }),
        );
        this.#disposables.add(
            deps.spotify.on('changed', () => {
                this.#follow();
                this.#notify();
            }),
        );
        this.#follow();
        this.#sync();
    }

    #follow(): void {
        const player = this.#deps.spotify.player;
        if (player === this.#seen) return;
        this.#seen = player;
        this.#seenAt = this.#now();
    }

    #sync(): void {
        if (this.#deps.soloist.running) this.#publish();
        else this.#withdraw();
    }

    #publish(): void {
        if (this.#player) return;
        const spotify = this.#deps.spotify;
        const control = (action: () => Promise<boolean | null>): void => {
            void action().catch(() => null);
        };
        const status = (): string => mprisStatus(spotify.player);
        const position = (): number => mprisPosition(spotify.player, this.#now() - this.#seenAt);
        this.#root = Gio.DBusExportedObject.wrapJSObject(ROOT_XML, {
            Raise: () => undefined,
            Quit: () => undefined,
            CanQuit: false,
            CanRaise: false,
            HasTrackList: false,
            Identity: MPRIS_IDENTITY,
            DesktopEntry: '',
            SupportedUriSchemes: [],
            SupportedMimeTypes: [],
        });
        this.#player = Gio.DBusExportedObject.wrapJSObject(PLAYER_XML, {
            PlayPause: () => {
                control(() => (spotify.player?.playing ? spotify.pause() : spotify.resume()));
            },
            Play: () => {
                control(() => spotify.resume());
            },
            Pause: () => {
                control(() => spotify.pause());
            },
            Stop: () => {
                control(() => spotify.pause());
            },
            Next: () => {
                control(() => spotify.next());
            },
            Previous: () => {
                control(() => spotify.previous());
            },
            get PlaybackStatus(): string {
                return status();
            },
            get Metadata(): Record<string, GLib.Variant> {
                return metadataVariants(spotify.player);
            },
            get Position(): number {
                return position();
            },
            Rate: 1,
            MinimumRate: 1,
            MaximumRate: 1,
            CanGoNext: true,
            CanGoPrevious: true,
            CanPlay: true,
            CanPause: true,
            CanSeek: false,
            CanControl: true,
        });
        this.#root.export(this.#bus, MPRIS_PATH);
        this.#player.export(this.#bus, MPRIS_PATH);
        this.#nameId = Gio.bus_own_name_on_connection(this.#bus, MPRIS_NAME, Gio.BusNameOwnerFlags.NONE, null, null);
        this.#release = spotify.watch();
        this.#status = status();
        this.#trackId = mprisMetadata(spotify.player)?.trackId ?? '';
    }

    #withdraw(): void {
        if (this.#nameId !== 0) Gio.bus_unown_name(this.#nameId);
        this.#nameId = 0;
        this.#player?.unexport();
        this.#root?.unexport();
        this.#player = null;
        this.#root = null;
        this.#release?.();
        this.#release = null;
    }

    #notify(): void {
        const player = this.#player;
        if (!player) return;
        const status = mprisStatus(this.#deps.spotify.player);
        if (status !== this.#status) {
            this.#status = status;
            player.emit_property_changed('PlaybackStatus', new GLib.Variant('s', status));
        }
        const trackId = mprisMetadata(this.#deps.spotify.player)?.trackId ?? '';
        if (trackId !== this.#trackId) {
            this.#trackId = trackId;
            player.emit_property_changed('Metadata', new GLib.Variant('a{sv}', metadataVariants(this.#deps.spotify.player)));
        }
    }

    destroy(): void {
        this.#disposables.dispose();
        this.#withdraw();
    }
}

function metadataVariants(player: Parameters<typeof mprisMetadata>[0]): Record<string, GLib.Variant> {
    const metadata = mprisMetadata(player);
    if (!metadata) return {'mpris:trackid': new GLib.Variant('o', '/org/mpris/MediaPlayer2/TrackList/NoTrack')};
    const variants: Record<string, GLib.Variant> = {
        'mpris:trackid': new GLib.Variant('o', metadata.trackId),
        'xesam:title': new GLib.Variant('s', metadata.title),
        'xesam:artist': new GLib.Variant('as', metadata.artist === '' ? [] : [metadata.artist]),
        'xesam:album': new GLib.Variant('s', metadata.album),
        'mpris:artUrl': new GLib.Variant('s', metadata.artUrl),
    };
    if (metadata.lengthUs !== null) variants['mpris:length'] = new GLib.Variant('x', metadata.lengthUs);
    return variants;
}
