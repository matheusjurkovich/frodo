import {SpotifyService} from './spotify-service.js';
import type {HttpMethod, SpotifyBackend, SpotifyHttpResponse} from './spotify-client.types.js';
import type {LocalPlayer} from './spotify-service.types.js';
import type {SoloistCommand} from './soloist.types.js';
import {createSettings, settle, waitFor, inLanguage} from '../../../tests/fixtures.js';
import type {FrodoSettings} from '../../settings/frodo-settings.js';
import {Timer} from '../../shared/timer.js';

const CLIENT_ID = '0123456789abcdef0123456789abcdef';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';

interface Call {
    readonly method: HttpMethod;
    readonly url: string;
    readonly token: string;
    readonly body: string | null;
}

type Reply = SpotifyHttpResponse | Promise<SpotifyHttpResponse>;

function ok(json: unknown, status = 200): SpotifyHttpResponse {
    return {status, body: json === null ? '' : JSON.stringify(json), retryAfter: null};
}

function tokens(access: string, refresh?: string): SpotifyHttpResponse {
    return ok({access_token: access, expires_in: 3600, ...(refresh ? {refresh_token: refresh} : {})});
}

class FakeBackend implements SpotifyBackend {
    stored: string | null = 'refresh-antigo';
    calls: Call[] = [];
    forms: string[] = [];
    opened: string[] = [];
    listening: ((query: string | null) => void) | null = null;
    listenResult = true;
    destroyed = false;
    route: (call: Call) => Reply = () => ok(null, 204);
    tokenReply: (body: string) => Reply = () => tokens('acesso-1');

    request(method: HttpMethod, url: string, token: string, body: string | null): Promise<SpotifyHttpResponse> {
        const call = {method, url, token, body};
        this.calls.push(call);
        return Promise.resolve(this.route(call));
    }

    postForm(url: string, body: string): Promise<SpotifyHttpResponse> {
        expect(url).toBe(TOKEN_URL);
        this.forms.push(body);
        return Promise.resolve(this.tokenReply(body));
    }

    lookupRefresh(): Promise<string | null> {
        return Promise.resolve(this.stored);
    }

    storeRefresh(token: string): Promise<void> {
        this.stored = token;
        return Promise.resolve();
    }

    clearRefresh(): Promise<void> {
        this.stored = null;
        return Promise.resolve();
    }

    randomBytes(length: number): Uint8Array {
        return new Uint8Array(length).fill(7);
    }

    sha256Hex(): string {
        return '00'.repeat(32);
    }

    listen(onQuery: (query: string | null) => void): boolean {
        if (!this.listenResult) return false;
        this.listening = onQuery;
        return true;
    }

    stopListening(): void {
        this.listening = null;
    }

    openUri(uri: string): void {
        this.opened.push(uri);
    }

    destroy(): void {
        this.destroyed = true;
    }

    state(): string {
        return /[?&]state=([^&]+)/.exec(this.opened[0] ?? '')?.[1] ?? '';
    }

    refresh(): string | null {
        return this.stored;
    }

    paths(): string[] {
        return this.calls.map(call => call.url.replace('https://api.spotify.com/v1', ''));
    }
}

function later<T>(ms: number, value: T): Promise<T> {
    return new Promise(resolve => {
        new Timer().once(ms, () => {
            resolve(value);
        });
    });
}

function device(id: string, name: string, active = false): unknown {
    return {id, name, type: 'Computer', is_active: active, is_restricted: false, volume_percent: 50};
}

describe('SpotifyService', () => {
    let settings: FrodoSettings;
    let backend: FakeBackend;
    let service: SpotifyService | null;

    function create(localPlayer?: LocalPlayer): SpotifyService {
        service = new SpotifyService({
            settings,
            backend,
            localPlayer,
            sleep: () => settle(1),
        });
        return service;
    }

    async function ready(localPlayer?: LocalPlayer): Promise<SpotifyService> {
        const created = create(localPlayer);
        await waitFor(created, () => created.status === 'ready');
        return created;
    }

    beforeEach(() => {
        settings = createSettings();
        settings.spotifyClientId = CLIENT_ID;
        backend = new FakeBackend();
        service = null;
    });

    afterEach(() => {
        service?.destroy();
    });

    it('sem client id fica em no-client-id e não toca no chaveiro nem na rede', async () => {
        settings.spotifyClientId = '';
        const created = create();
        await settle(5);
        expect(created.status).toBe('no-client-id');
        expect(backend.calls).toEqual([]);
        expect(backend.forms).toEqual([]);
    });

    it('sem refresh guardado fica em signed-out', async () => {
        backend.stored = null;
        const created = create();
        await waitFor(created, () => created.status === 'signed-out');
        expect(backend.forms).toEqual([]);
    });

    it('com refresh guardado fica pronto sem chamar a API até alguém olhar', async () => {
        const created = await ready();
        await settle(5);
        expect(backend.calls).toEqual([]);
        expect(backend.forms).toEqual([]);
        expect(created.account).toBeNull();
    });

    it('ao olhar carrega a conta e o player, e para o poll quando deixa de olhar', async () => {
        backend.route = call => (call.url.endsWith('/me') ? ok({id: 'eu', display_name: 'Matheus'}) : ok(null, 204));
        const every = spyOn(Timer.prototype, 'every').and.callThrough();
        const stop = spyOn(Timer.prototype, 'stop').and.callThrough();
        const created = await ready();
        const release = created.watch();
        await waitFor(created, () => created.account !== null);
        expect(created.account).toEqual({id: 'eu', name: 'Matheus'});
        expect(every).toHaveBeenCalledWith(5, jasmine.any(Function));
        stop.calls.reset();
        release();
        expect(stop).toHaveBeenCalled();
    });

    it('a aba e a pílula olham juntas: o poll só para quando a última deixa de olhar', async () => {
        backend.route = call => (call.url.endsWith('/me') ? ok({id: 'eu', display_name: 'Matheus'}) : ok(null, 204));
        const stop = spyOn(Timer.prototype, 'stop').and.callThrough();
        const created = await ready();
        const tab = created.watch();
        const pill = created.watch();
        await waitFor(created, () => created.account !== null);
        stop.calls.reset();
        tab();
        expect(stop).not.toHaveBeenCalled();
        pill();
        expect(stop).toHaveBeenCalled();
    });

    it('login: state diferente no callback é recusado e não troca código', async () => {
        backend.stored = null;
        const created = create();
        await waitFor(created, () => created.status === 'signed-out');
        created.connect();
        expect(created.status).toBe('connecting');
        expect(backend.opened.length).toBe(1);
        backend.listening?.('code=abc&state=outro');
        await settle(5);
        expect(backend.forms).toEqual([]);
        expect(created.status).toBe('connecting');
        created.cancelConnect();
        expect(backend.listening).toBeNull();
        expect(created.status).toBe('signed-out');
    });

    it('login: troca o código, guarda o refresh e carrega a conta', async () => {
        backend.stored = null;
        backend.tokenReply = () => tokens('acesso-1', 'refresh-novo');
        backend.route = () => ok({id: 'eu', display_name: 'Matheus'});
        const created = create();
        await waitFor(created, () => created.status === 'signed-out');
        created.connect();
        const state = backend.state();
        backend.listening?.(`code=abc&state=${state}`);
        await waitFor(created, () => created.status === 'ready' && created.account !== null);
        expect(backend.forms[0]).toContain('grant_type=authorization_code');
        expect(backend.forms[0]).toContain('code=abc');
        expect(backend.refresh()).toBe('refresh-novo');
        expect(backend.listening).toBeNull();
    });

    it('login: acesso negado volta para signed-out sem trocar código', async () => {
        backend.stored = null;
        const created = create();
        await waitFor(created, () => created.status === 'signed-out');
        created.connect();
        const state = backend.state();
        backend.listening?.(`error=access_denied&state=${state}`);
        await waitFor(created, () => created.status === 'signed-out');
        expect(backend.forms).toEqual([]);
    });

    it('login: porta ocupada avisa e não abre o navegador', async () => {
        backend.stored = null;
        backend.listenResult = false;
        const created = create();
        await waitFor(created, () => created.status === 'signed-out');
        created.connect();
        expect(created.status).toBe('signed-out');
        expect(created.error).toContain('43117');
        expect(backend.opened).toEqual([]);
    });

    it('401 com refresh válido renova uma vez e repete o pedido', async () => {
        let refreshes = 0;
        backend.tokenReply = () => tokens(`acesso-${String(++refreshes)}`);
        backend.route = call => (call.token === 'acesso-1' ? ok({error: {status: 401}}, 401) : ok({id: 'eu'}));
        const created = await ready();
        created.ensureAccount();
        await waitFor(created, () => created.account !== null);
        expect(refreshes).toBe(2);
        expect(backend.calls.map(call => call.token)).toEqual(['acesso-1', 'acesso-2']);
    });

    it('401 de novo depois de renovar vira signed-out sem laço', async () => {
        backend.route = () => ok({error: {status: 401}}, 401);
        const created = await ready();
        created.ensureAccount();
        await waitFor(created, () => created.status === 'signed-out');
        expect(backend.calls.length).toBe(2);
        expect(backend.forms.length).toBe(2);
    });

    it('refresh novo na resposta substitui o antigo no chaveiro', async () => {
        backend.tokenReply = () => tokens('acesso-1', 'refresh-rodado');
        backend.route = () => ok({id: 'eu'});
        const created = await ready();
        created.ensureAccount();
        await waitFor(created, () => created.account !== null);
        expect(backend.forms[0]).toContain('refresh_token=refresh-antigo');
        expect(backend.stored).toBe('refresh-rodado');
    });

    it('invalid_grant apaga o refresh e vira signed-out', async () => {
        backend.tokenReply = () => ok({error: 'invalid_grant'}, 400);
        const created = await ready();
        created.ensureAccount();
        await waitFor(created, () => created.status === 'signed-out');
        expect(backend.stored).toBeNull();
    });

    it('trocar o client id desconecta e apaga o refresh', async () => {
        const created = await ready();
        settings.spotifyClientId = 'fedcba9876543210fedcba9876543210';
        await waitFor(created, () => created.status === 'signed-out');
        await settle(1);
        expect(backend.stored).toBeNull();
    });

    it('pesquisa digitada rápido: só a resposta da última vale', async () => {
        backend.route = call =>
            call.url.includes('q=pri') ? later(30, ok({tracks: {items: [], total: 1}})) : ok({tracks: {items: [], total: 2}});
        const created = await ready();
        const first = created.search('pri');
        const second = created.search('primeira');
        expect(await second).not.toBeNull();
        expect(await first).toBeNull();
    });

    it('429 respeita o Retry-After e não chama a API antes', async () => {
        let now = 1_000_000;
        service = new SpotifyService({settings, backend, now: () => now});
        const created = service;
        await waitFor(created, () => created.status === 'ready');
        backend.route = () => ({status: 429, body: '', retryAfter: '7'});
        await expectAsync(created.search('a')).toBeRejected();
        const before = backend.calls.length;
        now += 3000;
        await expectAsync(created.search('b')).toBeRejected();
        expect(backend.calls.length).toBe(before);
        now += 5000;
        backend.route = () => ok({});
        await expectAsync(created.search('c')).toBeResolved();
        expect(backend.calls.length).toBe(before + 1);
    });

    it('play sem dispositivo liga o player do frodo, espera ele aparecer e toca nele', async () => {
        let started = 0;
        let up = false;
        const local: LocalPlayer = {
            ready: true,
            deviceName: 'frodo',
            start: () => {
                started++;
                up = true;
                return Promise.resolve(true);
            },
            control: () => false,
        };
        backend.route = call => {
            if (call.url.endsWith('/me/player/devices')) return ok({devices: up ? [device('d1', 'frodo')] : []});
            if (call.url.includes('/me/player/play') && !call.url.includes('device_id')) {
                return ok({error: {status: 404, reason: 'NO_ACTIVE_DEVICE'}}, 404);
            }
            return ok(null, 204);
        };
        const created = await ready(local);
        expect(await created.play({kind: 'tracks', uris: ['spotify:track:1']})).toBeTrue();
        expect(started).toBe(1);
        expect(backend.paths()).toContain('/me/player/play?device_id=d1');
        expect(created.notice).toBeNull();
    });

    it('player do frodo que não liga vira aviso sem tocar em outro lugar', async () => {
        const failing: LocalPlayer = {ready: true, deviceName: 'frodo', start: () => Promise.resolve(false), control: () => false};
        backend.route = call => {
            if (call.url.endsWith('/me/player/devices')) return ok({devices: [device('d4', 'notebook')]});
            if (call.url.includes('/me/player/play') && !call.url.includes('device_id')) {
                return ok({error: {status: 404, reason: 'NO_ACTIVE_DEVICE'}}, 404);
            }
            return ok(null, 204);
        };
        const created = await ready(failing);
        expect(await created.play({kind: 'tracks', uris: ['spotify:track:1']})).toBeNull();
        expect(created.notice).toBe('Não deu para ligar o player do frodo. Confira em Configurações › Spotify.');
        expect(backend.paths()).not.toContain('/me/player/play?device_id=d4');
    });

    it('shows an existing notice in the new language', async () => {
        backend.route = call =>
            call.url.includes('/me/player/play') ? ok({error: {status: 403, reason: 'PREMIUM_REQUIRED'}}, 403) : ok({devices: []});
        const created = await ready();
        await created.play({kind: 'tracks', uris: ['spotify:track:1']});
        expect(created.notice).toBe('O Spotify só deixa controlar o player com Premium.');
        expect(inLanguage('en', () => created.notice)).toBe('Spotify only lets you control the player with Premium.');
    });

    it('aviso fechado volta quando o mesmo erro acontece de novo', async () => {
        const failing: LocalPlayer = {ready: true, deviceName: 'frodo', start: () => Promise.resolve(false), control: () => false};
        backend.route = call => {
            if (call.url.includes('/me/player/play')) return ok({error: {status: 404, reason: 'NO_ACTIVE_DEVICE'}}, 404);
            return ok(call.url.endsWith('/me/player/devices') ? {devices: []} : null);
        };
        const created = await ready(failing);
        await created.play({kind: 'tracks', uris: ['spotify:track:1']});
        const changed = jasmine.createSpy('changed');
        created.on('changed', changed);
        created.dismissNotice();
        expect(created.notice).toBeNull();
        expect(changed).toHaveBeenCalledTimes(1);
        created.dismissNotice();
        expect(changed).toHaveBeenCalledTimes(1);
        await created.play({kind: 'tracks', uris: ['spotify:track:1']});
        expect(created.notice).toBe('Não deu para ligar o player do frodo. Confira em Configurações › Spotify.');
    });

    it('play sem dispositivo ativo usa o frodo já ligado sem ligar de novo', async () => {
        let started = 0;
        const local: LocalPlayer = {
            ready: true,
            deviceName: 'frodo',
            start: () => {
                started++;
                return Promise.resolve(true);
            },
            control: () => false,
        };
        backend.route = call => {
            if (call.url.endsWith('/me/player/devices')) return ok({devices: [device('d3', 'frodo')]});
            if (call.url.includes('/me/player/play') && !call.url.includes('device_id')) {
                return ok({error: {status: 404, reason: 'NO_ACTIVE_DEVICE'}}, 404);
            }
            return ok(null, 204);
        };
        const created = await ready(local);
        expect(await created.play({kind: 'tracks', uris: ['spotify:track:1']})).toBeTrue();
        expect(started).toBe(0);
        expect(backend.paths()).toContain('/me/player/play?device_id=d3');
    });

    it('erro de comando vira aviso e não estoura', async () => {
        backend.route = () => ok({error: {status: 403, reason: 'PREMIUM_REQUIRED'}}, 403);
        const created = await ready();
        expect(await created.pause()).toBeNull();
        expect(created.notice).not.toBeNull();
    });

    function playerJson(playing: boolean, volume = 50, name = 'PC'): unknown {
        return {
            device: {id: 'd1', name, type: 'Computer', is_active: true, is_restricted: false, volume_percent: volume},
            is_playing: playing,
            shuffle_state: false,
            repeat_state: 'off',
            progress_ms: 1000,
            item: null,
        };
    }

    it('pausar muda o player na hora e a leitura atrasada do Spotify não desfaz', async () => {
        let answer: (reply: SpotifyHttpResponse) => void = () => undefined;
        backend.route = call => {
            if (call.url.endsWith('/me/player')) return ok(playerJson(true));
            if (call.url.endsWith('/devices')) return ok({devices: []});
            return new Promise<SpotifyHttpResponse>(resolve => {
                answer = resolve;
            });
        };
        const created = await ready();
        await created.refreshPlayer();
        expect(created.player?.playing).toBeTrue();
        const pausing = created.pause();
        expect(created.player?.playing).toBeFalse();
        await settle(2);
        answer(ok(null, 204));
        expect(await pausing).toBeTrue();
        expect(created.player?.playing).toBeFalse();
    });

    it('pausar não volta a tocar enquanto o Spotify demora a confirmar a pausa', async () => {
        let now = 1_000_000;
        let pausedAt = Infinity;
        backend.route = call => {
            if (call.url.endsWith('/me/player')) return ok(playerJson(now < pausedAt + 6000));
            if (call.url.endsWith('/devices')) return ok({devices: []});
            return ok(null, 204);
        };
        service = new SpotifyService({
            settings,
            backend,
            now: () => now,
            sleep: ms => {
                now += ms;
                return Promise.resolve();
            },
        });
        const created = service;
        await waitFor(created, () => created.status === 'ready');
        await created.refreshPlayer();
        const seen: boolean[] = [];
        created.on('changed', () => seen.push(created.player?.playing ?? false));
        pausedAt = now;
        const pausing = created.pause();
        for (let step = 0; step < 5; step++) {
            now += 1500;
            await created.refreshPlayer();
        }
        await pausing;
        expect(seen).not.toContain(true);
        expect(created.player?.playing).toBeFalse();
    });

    it('volume novo fica no player enquanto o Spotify ainda devolve o antigo', async () => {
        backend.route = call => {
            if (call.url.endsWith('/me/player')) return ok(playerJson(true, 30));
            if (call.url.endsWith('/devices')) return ok({devices: []});
            return ok(null, 204);
        };
        const created = await ready();
        await created.refreshPlayer();
        const changing = created.setVolume(72);
        expect(created.player?.device?.volume).toBe(72);
        await changing;
        await created.refreshPlayer();
        expect(created.player?.device?.volume).toBe(72);
    });

    it('comando recusado volta o player para o estado do Spotify', async () => {
        backend.route = call => {
            if (call.url.endsWith('/me/player')) return ok(playerJson(true));
            if (call.url.endsWith('/devices')) return ok({devices: []});
            return ok({error: {status: 403, reason: 'PREMIUM_REQUIRED'}}, 403);
        };
        const created = await ready();
        await created.refreshPlayer();
        expect(await created.pause()).toBeNull();
        await waitFor(created, () => created.player?.playing === true);
        expect(created.notice).not.toBeNull();
    });

    it('com o frodo tocando, os comandos vão pelo Soloist e não pela Web API', async () => {
        const sent: SoloistCommand[] = [];
        const local: LocalPlayer = {
            ready: true,
            deviceName: 'frodo',
            start: () => Promise.resolve(true),
            control: command => {
                sent.push(command);
                return true;
            },
        };
        backend.route = call => {
            if (call.url.endsWith('/me/player')) return ok(playerJson(true, 50, 'frodo'));
            if (call.url.endsWith('/devices')) return ok({devices: []});
            return ok(null, 204);
        };
        const created = await ready(local);
        await created.refreshPlayer();
        expect(await created.pause()).toBeTrue();
        expect(await created.setVolume(31)).toBeTrue();
        expect(await created.setRepeat('track')).toBeTrue();
        expect(sent).toEqual([{kind: 'pause'}, {kind: 'volume', volume: 31}, {kind: 'repeat', mode: 'track'}]);
        expect(backend.calls.filter(call => call.method !== 'GET')).toEqual([]);
    });

    it('Soloist sem websocket ou outro dispositivo ativo seguem pela Web API', async () => {
        let name = 'frodo';
        const sent: SoloistCommand[] = [];
        const local: LocalPlayer = {
            ready: true,
            deviceName: 'frodo',
            start: () => Promise.resolve(true),
            control: command => {
                sent.push(command);
                return false;
            },
        };
        backend.route = call => {
            if (call.url.endsWith('/me/player')) return ok(playerJson(true, 50, name));
            if (call.url.endsWith('/devices')) return ok({devices: []});
            return ok(null, 204);
        };
        const created = await ready(local);
        await created.refreshPlayer();
        expect(await created.next()).toBeTrue();
        expect(sent).toEqual([{kind: 'next'}]);
        name = 'celular';
        await created.refreshPlayer();
        expect(await created.pause()).toBeTrue();
        expect(sent).toEqual([{kind: 'next'}]);
        expect(backend.paths()).toContain('/me/player/next');
        expect(backend.paths()).toContain('/me/player/pause');
    });

    it('conta que chega depois de desconectar é descartada', async () => {
        backend.route = () => later(20, ok({id: 'eu'}));
        const created = await ready();
        created.ensureAccount();
        await settle(1);
        await created.disconnect();
        await settle(40);
        expect(created.account).toBeNull();
        expect(created.status).toBe('signed-out');
    });

    it('destroy descarta resposta que chega depois', async () => {
        backend.route = () => later(20, ok({id: 'eu'}));
        const created = await ready();
        created.ensureAccount();
        await settle(1);
        created.destroy();
        service = null;
        await settle(40);
        expect(created.account).toBeNull();
        expect(backend.destroyed).toBeTrue();
    });
});
