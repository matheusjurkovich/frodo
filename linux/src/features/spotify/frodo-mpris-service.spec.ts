import GLib from 'gi://GLib';
import Gio from 'gi://Gio';

import {FrodoMpris} from './frodo-mpris-service.js';
import type {PlayerState} from './spotify.types.js';
import {Emitter} from '../../shared/emitter.js';
import {PrivateBus, settle} from '../../../tests/fixtures.js';

const NAME = 'org.mpris.MediaPlayer2.frodo';
const PATH = '/org/mpris/MediaPlayer2';

class FakeSpotify extends Emitter<{changed: []}> {
    player: PlayerState | null = null;
    readonly calls: string[] = [];
    watchers = 0;

    watch(): () => void {
        this.watchers++;
        return () => {
            this.watchers--;
        };
    }

    pause(): Promise<boolean | null> {
        this.calls.push('pause');
        return Promise.resolve(true);
    }

    resume(): Promise<boolean | null> {
        this.calls.push('resume');
        return Promise.resolve(true);
    }

    next(): Promise<boolean | null> {
        this.calls.push('next');
        return Promise.resolve(true);
    }

    previous(): Promise<boolean | null> {
        this.calls.push('previous');
        return Promise.resolve(true);
    }

    set(player: PlayerState | null): void {
        this.player = player;
        this.emit('changed');
    }
}

class FakeSoloist extends Emitter<{changed: []}> {
    running = false;

    set(running: boolean): void {
        this.running = running;
        this.emit('changed');
    }
}

function playing(value: boolean): PlayerState {
    return {
        device: null,
        playing: value,
        shuffle: false,
        repeat: 'off',
        progressMs: 0,
        item: {
            kind: 'track',
            id: 't1',
            uri: 'spotify:track:t1',
            title: "Tears Don't Fall",
            subtitle: '',
            durationMs: 348000,
            imageUrl: 'https://i.scdn.co/capa',
            album: 'The Poison',
            artist: 'Bullet For My Valentine',
        },
        contextUri: null,
    };
}

async function eventually(check: () => boolean): Promise<void> {
    for (let waited = 0; waited < 2000 && !check(); waited += 20) await settle(20);
}

describe('FrodoMpris', () => {
    let bus: PrivateBus;
    let client: Gio.DBusConnection;
    let spotify: FakeSpotify;
    let soloist: FakeSoloist;
    let mpris: FrodoMpris | null = null;
    let now = 0;

    function owned(): boolean {
        const reply = client.call_sync(
            'org.freedesktop.DBus',
            '/org/freedesktop/DBus',
            'org.freedesktop.DBus',
            'NameHasOwner',
            new GLib.Variant('(s)', [NAME]),
            new GLib.VariantType('(b)'),
            Gio.DBusCallFlags.NONE,
            -1,
            null,
        );
        return reply.deepUnpack<[boolean]>()[0];
    }

    function invoke(method: string, parameters: GLib.Variant | null, iface = 'org.mpris.MediaPlayer2.Player'): Promise<GLib.Variant> {
        return new Promise((resolve, reject) => {
            client.call(NAME, PATH, iface, method, parameters, null, Gio.DBusCallFlags.NONE, -1, null, (_source, result) => {
                try {
                    resolve(client.call_finish(result));
                } catch (error) {
                    reject(error instanceof Error ? error : new Error(String(error)));
                }
            });
        });
    }

    async function call(method: string): Promise<void> {
        await invoke(method, null);
    }

    async function property(name: string): Promise<unknown> {
        const reply = await invoke(
            'Get',
            new GLib.Variant('(ss)', ['org.mpris.MediaPlayer2.Player', name]),
            'org.freedesktop.DBus.Properties',
        );
        return reply.recursiveUnpack<[unknown]>()[0];
    }

    beforeEach(() => {
        bus = new PrivateBus();
        client = bus.connect();
        spotify = new FakeSpotify();
        soloist = new FakeSoloist();
        mpris = new FrodoMpris({spotify, soloist, bus: bus.connect(), now: () => now});
    });

    afterEach(() => {
        mpris?.destroy();
        mpris = null;
        bus.destroy();
    });

    it('publica o player do frodo no MPRIS só enquanto o Soloist roda', async () => {
        await settle(50);
        expect(owned()).toBeFalse();
        soloist.set(true);
        await eventually(owned);
        expect(owned()).toBeTrue();
        expect(spotify.watchers).toBe(1);
        soloist.set(false);
        await eventually(() => !owned());
        expect(owned()).toBeFalse();
        expect(spotify.watchers).toBe(0);
    });

    it('teclas de mídia: tocar e pausar alterna, próxima e anterior vão ao Spotify', async () => {
        spotify.set(playing(true));
        soloist.set(true);
        await eventually(owned);
        await call('PlayPause');
        spotify.set(playing(false));
        await call('PlayPause');
        await call('Next');
        await call('Previous');
        await call('Pause');
        await call('Play');
        expect(spotify.calls).toEqual(['pause', 'resume', 'next', 'previous', 'pause', 'resume']);
    });

    it('status e faixa seguem o player do Spotify', async () => {
        spotify.set(playing(true));
        soloist.set(true);
        await eventually(owned);
        expect(await property('PlaybackStatus')).toBe('Playing');
        expect(await property('Metadata')).toEqual({
            'mpris:trackid': '/org/mpris/MediaPlayer2/frodo/track/t1',
            'xesam:title': "Tears Don't Fall",
            'xesam:artist': ['Bullet For My Valentine'],
            'xesam:album': 'The Poison',
            'mpris:artUrl': 'https://i.scdn.co/capa',
            'mpris:length': 348000000,
        });
        spotify.set(playing(false));
        expect(await property('PlaybackStatus')).toBe('Paused');
    });

    it('posição anda desde a última leitura do Spotify enquanto toca', async () => {
        soloist.set(true);
        await eventually(owned);
        now = 1000;
        spotify.set({...playing(true), progressMs: 41000});
        now = 3000;
        expect(await property('Position')).toBe(43000000);
    });
});
