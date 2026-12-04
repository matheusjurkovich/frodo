import {SpotifyService} from './spotify-service.js';
import {LibrespotService} from './librespot-service.js';
import type {LibrespotChild, LibrespotHost} from './librespot-client.types.js';
import type {HttpMethod, SpotifyBackend, SpotifyHttpResponse} from './spotify-client.types.js';
import {NO_DEVICE} from './spotify-service.const.js';
import {ERROR_TEXT} from './spotify.const.js';
import {settle} from '../../../tests/fixtures.js';
import {Timer} from '../../shared/timer.js';

class Host implements LibrespotHost {
    readonly configDir = '/c';
    installed = true;
    credentials = true;
    spawned = 0;

    machine(): Promise<string> {
        return Promise.resolve('x86_64');
    }

    binary(): string | null {
        return this.installed ? '/bin/go-librespot' : null;
    }

    ownBinary(): boolean {
        return this.installed;
    }

    installedVersion(): string | null {
        return null;
    }

    hasCredentials(): boolean {
        return this.credentials;
    }

    download(): Promise<Uint8Array | null> {
        return Promise.resolve(null);
    }

    sha256(): string {
        return '';
    }

    extract(): Promise<boolean> {
        return Promise.resolve(false);
    }

    remove(): Promise<void> {
        return Promise.resolve();
    }

    spawn(): LibrespotChild {
        this.spawned++;
        return {terminate: () => undefined, kill: () => undefined};
    }

    openUri(): void {
        return;
    }

    destroy(): void {
        return;
    }
}

interface Call {
    readonly method: HttpMethod;
    readonly path: string;
    readonly body: string | undefined;
}

class Backend implements SpotifyBackend {
    calls: Call[] = [];
    route: (call: Call) => SpotifyHttpResponse = () => ({status: 200, body: '{}'});

    request(method: HttpMethod, path: string, body?: string): Promise<SpotifyHttpResponse> {
        const call = {method, path, body};
        this.calls.push(call);
        return Promise.resolve(this.route(call));
    }

    commands(): unknown[] {
        return this.calls.filter(call => call.path === '/connect/command').map(call => JSON.parse(call.body ?? 'null') as unknown);
    }

    destroy(): void {
        return;
    }
}

const ok = (body: unknown, status = 200): SpotifyHttpResponse => ({status, body: JSON.stringify(body)});

function cluster(devices: {id: string; active?: boolean; canTransfer?: boolean}[]): unknown {
    return {
        active_device_id: devices.find(item => item.active)?.id ?? '',
        devices: devices.map(item => ({
            id: item.id,
            name: item.id,
            type: 'smartphone',
            volume: 32768,
            is_self: false,
            is_active: item.active === true,
            is_offline: false,
            can_transfer: item.canTransfer !== false,
        })),
        now_playing: {track_uri: 'spotify:track:1', track_name: 'A', playing: true, paused: false, position: 10, duration: 100},
    };
}

describe('SpotifyService', () => {
    let host: Host;
    let backend: Backend;
    let player: LibrespotService;
    let service: SpotifyService;
    let every: jasmine.Spy;

    function create(): SpotifyService {
        player = new LibrespotService({host});
        service = new SpotifyService({player, backend, sleep: () => settle(0)});
        return service;
    }

    beforeEach(() => {
        host = new Host();
        backend = new Backend();
        every = spyOn(Timer.prototype, 'every');
    });

    afterEach(() => {
        service.destroy();
        player.destroy();
    });

    it('o estado segue o player: sem binário, sem login e pronto', () => {
        host.installed = false;
        expect(create().status).toBe('no-player');
        service.destroy();
        player.destroy();
        host.installed = true;
        host.credentials = false;
        expect(create().status).toBe('signed-out');
        service.destroy();
        player.destroy();
        host.credentials = true;
        expect(create().status).toBe('ready');
    });

    it('espera a API local subir antes de desistir', async () => {
        let tries = 0;
        backend.route = () => (++tries < 3 ? {status: 0, body: ''} : ok({username: 'ana'}));
        create().ensureAccount();
        await settle(5);
        expect(tries).toBe(3);
        expect(service.account?.name).toBe('ana');
        expect(host.spawned).toBe(1);
    });

    it('toca no dispositivo ativo, curtidas como coleção do usuário', async () => {
        backend.route = call => {
            if (call.path === '/status') return ok({username: 'ana'});
            if (call.path === '/connect/devices') return ok(cluster([{id: 'pc'}, {id: 'phone', active: true}]));
            return ok(null);
        };
        create().ensureAccount();
        await settle(5);
        expect(await service.play({uri: 'spotify:collection:tracks', skipTo: 'spotify:track:9'})).toBeTrue();
        expect(backend.commands()).toEqual([
            {device_id: 'phone', endpoint: 'play', uri: 'spotify:user:ana:collection', skip_to_uri: 'spotify:track:9'},
        ]);
        expect(service.notice).toBeNull();
    });

    it('sem dispositivo ativo toca no primeiro que aceita transferência', async () => {
        backend.route = call =>
            call.path === '/connect/devices' ? ok(cluster([{id: 'tv', canTransfer: false}, {id: 'phone'}])) : ok(null);
        expect(await create().play({uri: 'spotify:playlist:1'})).toBeTrue();
        expect(backend.commands()).toEqual([{device_id: 'phone', endpoint: 'play', uri: 'spotify:playlist:1'}]);
    });

    it('sem nenhum dispositivo avisa para abrir o Spotify', async () => {
        backend.route = call => (call.path === '/connect/devices' ? ok(cluster([])) : ok(null));
        expect(await create().play({uri: 'spotify:playlist:1'})).toBeFalse();
        expect(service.notice).toBe(NO_DEVICE);
        expect(backend.commands()).toEqual([]);
    });

    it('comandos vão para o dispositivo ativo; volume em escala do cluster', async () => {
        backend.route = call => (call.path === '/connect/devices' ? ok(cluster([{id: 'phone', active: true}])) : ok(null));
        create();
        await service.refreshPlayer();
        expect(service.player?.device.id).toBe('phone');
        await service.pause();
        await service.setVolume(50);
        expect(backend.commands()).toEqual([
            {device_id: 'phone', endpoint: 'pause'},
            {device_id: 'phone', endpoint: 'set_volume', volume: 32768},
        ]);
    });

    it('pausar sem dispositivo ativo avisa', async () => {
        expect(await create().pause()).toBeFalse();
        expect(service.notice).toBe(NO_DEVICE);
    });

    it('troca de dispositivo pela transferência', async () => {
        await create().transfer('phone');
        const call = backend.calls.find(item => item.path === '/connect/transfer');
        expect(JSON.parse(call?.body ?? 'null')).toEqual({device_id: 'phone'});
    });

    it('busca sem suporte no player diz que chega na próxima versão', async () => {
        backend.route = call => (call.path.startsWith('/search/') ? {status: 404, body: ''} : ok(null));
        await expectAsync(create().search('daft')).toBeRejectedWithError(ERROR_TEXT.searchUnavailable);
    });

    it('busca junta os quatro tipos; resposta velha é descartada', async () => {
        backend.route = call => ok({total: 1, items: [{uri: `${call.path.split('?')[0] ?? ''}:1`, name: 'x'}]});
        create();
        const first = service.search('daft');
        const second = service.search('daft punk');
        expect(await first).toBeNull();
        const results = await second;
        expect(results?.total).toEqual({track: 1, artist: 1, album: 1, playlist: 1});
        expect(results?.album[0]?.uri).toBe('/search/albums:1');
    });

    it('lê todas as páginas de playlists', async () => {
        backend.route = call => {
            const offset = Number(/offset=(\d+)/.exec(call.path)?.[1] ?? '0');
            return ok({
                total: 3,
                items:
                    offset === 0
                        ? [
                              {uri: 'p1', name: 'a'},
                              {uri: 'p2', name: 'b'},
                          ]
                        : [{uri: 'p3', name: 'c'}],
            });
        };
        expect((await create().playlists()).map(item => item.uri)).toEqual(['p1', 'p2', 'p3']);
    });

    it('curtidas esperam a lista ficar pronta', async () => {
        let tries = 0;
        backend.route = () =>
            ++tries < 3
                ? ok({ready: false, length: 0, cached: 0, tracks: []})
                : ok({ready: true, length: 1, cached: 1, tracks: [{uri: 't', track: {uri: 't', name: 'A', artist_names: ['X']}}]});
        const saved = await create().savedTracks();
        expect(saved.total).toBe(1);
        expect(saved.tracks.map(track => track.title)).toEqual(['A']);
        expect(backend.calls[0]?.path).toBe('/context/tracks?uri=spotify%3Acollection%3Atracks');
    });

    it('olhar a aba segura o player ligado e lê o cluster', async () => {
        backend.route = call => (call.path === '/connect/devices' ? ok(cluster([{id: 'phone', active: true}])) : ok({username: 'ana'}));
        create().setWatching(true);
        await settle(5);
        expect(host.spawned).toBe(1);
        expect(service.devices.map(item => item.id)).toEqual(['phone']);
        expect(every).toHaveBeenCalled();
    });
});
