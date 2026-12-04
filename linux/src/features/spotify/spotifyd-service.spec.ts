import {SpotifydService} from './spotifyd-service.js';
import type {SpotifydChild, SpotifydChildHandlers, SpotifydHost} from './spotifyd-client.types.js';
import {SPOTIFYD_SHA512} from './spotifyd.const.js';
import {createSettings, settle} from '../../../tests/fixtures.js';
import type {FrodoSettings} from '../../settings/frodo-settings.js';
import {Timer} from '../../shared/timer.js';

class FakeChild implements SpotifydChild {
    readonly pid = '4242';
    signals: string[] = [];
    alive = true;
    exitOnTerm = true;

    constructor(readonly handlers: SpotifydChildHandlers) {}

    terminate(): void {
        this.signals.push('TERM');
        if (this.exitOnTerm) this.exit();
    }

    kill(): void {
        this.signals.push('KILL');
        this.exit();
    }

    exit(): void {
        if (!this.alive) return;
        this.alive = false;
        this.handlers.onExit();
    }
}

class FakeHost implements SpotifydHost {
    readonly cacheDir = '/cache/frodo/spotifyd';
    arch = 'x86_64';
    installed = false;
    pathBinary: string | null = null;
    credentials = false;
    bytes: Uint8Array | null = new Uint8Array([1, 2, 3]);
    hash = SPOTIFYD_SHA512.x86_64;
    extracted: string[] = [];
    removed = 0;
    authLines: string[] = [];
    authOk = true;
    opened: string[] = [];
    spawned: string[][] = [];
    children: FakeChild[] = [];
    playing = false;
    destroyed = false;

    machine(): Promise<string> {
        return Promise.resolve(this.arch);
    }

    binary(): string | null {
        return this.installed ? '/data/frodo/bin/spotifyd' : this.pathBinary;
    }

    ownBinary(): boolean {
        return this.installed;
    }

    installedVersion(): string | null {
        return this.installed ? 'v0.4.2' : null;
    }

    hasCredentials(): boolean {
        return this.credentials;
    }

    download(_url: string, onProgress: (fraction: number) => void): Promise<Uint8Array | null> {
        onProgress(0.5);
        return Promise.resolve(this.bytes);
    }

    sha512(): string {
        return this.hash;
    }

    extract(_bytes: Uint8Array, version: string): Promise<boolean> {
        this.extracted.push(version);
        this.installed = true;
        return Promise.resolve(true);
    }

    remove(): Promise<void> {
        this.removed++;
        this.installed = false;
        this.credentials = false;
        return Promise.resolve();
    }

    authenticate(_argv: string[], onLine: (line: string) => void): Promise<boolean> {
        for (const line of this.authLines) onLine(line);
        if (this.authOk) this.credentials = true;
        return Promise.resolve(this.authOk);
    }

    cancelAuthenticate(): void {
        this.authOk = false;
    }

    spawn(argv: string[], handlers: SpotifydChildHandlers): SpotifydChild {
        this.spawned.push(argv);
        const child = new FakeChild(handlers);
        this.children.push(child);
        return child;
    }

    isPlaying(): Promise<boolean> {
        return Promise.resolve(this.playing);
    }

    openUri(uri: string): void {
        this.opened.push(uri);
    }

    destroy(): void {
        this.destroyed = true;
    }

    last(): FakeChild {
        const child = this.children.at(-1);
        if (child === undefined) throw new Error('nenhum processo');
        return child;
    }
}

describe('SpotifydService', () => {
    let settings: FrodoSettings;
    let host: FakeHost;
    let now: number;
    let service: SpotifydService | null;

    function create(): SpotifydService {
        service = new SpotifydService({settings, host, now: () => now});
        return service;
    }

    function ready(): SpotifydService {
        host.installed = true;
        host.credentials = true;
        return create();
    }

    beforeEach(() => {
        settings = createSettings();
        settings.spotifyPlayer = 'spotifyd';
        host = new FakeHost();
        now = 1_000_000;
        service = null;
    });

    afterEach(() => {
        service?.destroy();
    });

    it('sem binário fica missing; com binário e sem login, signed-out', () => {
        expect(create().status).toBe('missing');
        service?.destroy();
        host.pathBinary = '/usr/bin/spotifyd';
        const fromPath = create();
        expect(fromPath.status).toBe('signed-out');
        expect(fromPath.removable).toBeFalse();
    });

    it('instala conferindo o SHA-512 da release', async () => {
        const created = create();
        expect(await created.install()).toBeTrue();
        expect(host.extracted).toEqual(['v0.4.2']);
        expect(created.status).toBe('signed-out');
        expect(created.error).toBeNull();
    });

    it('hash diferente não instala e avisa', async () => {
        host.hash = '0'.repeat(128);
        const created = create();
        expect(await created.install()).toBeFalse();
        expect(host.extracted).toEqual([]);
        expect(created.status).toBe('missing');
        expect(created.error).toBe('O download não bateu com a assinatura da release.');
    });

    it('arquitetura sem asset não baixa nada', async () => {
        host.arch = 'armv7l';
        const download = spyOn(host, 'download').and.callThrough();
        const created = create();
        expect(await created.install()).toBeFalse();
        expect(download).not.toHaveBeenCalled();
        expect(created.status).toBe('unsupported');
    });

    it('login do player abre o endereço que o spotifyd imprime e fica pronto', async () => {
        host.installed = true;
        host.authLines = ['Listening', 'Browse to: https://accounts.spotify.com/authorize?x=1', 'https://accounts.spotify.com/outro'];
        const created = create();
        expect(await created.authenticate()).toBeTrue();
        expect(host.opened).toEqual(['https://accounts.spotify.com/authorize?x=1']);
        expect(created.status).toBe('ready');
        expect(created.ready).toBeTrue();
    });

    it('nada liga sem pedido', async () => {
        ready();
        await settle(5);
        expect(host.spawned).toEqual([]);
    });

    it('start liga o spotifyd com os argumentos do frodo uma vez só', async () => {
        const created = ready();
        expect(await created.start()).toBeTrue();
        expect(await created.start()).toBeTrue();
        expect(host.spawned.length).toBe(1);
        expect(host.spawned[0]).toContain('--no-daemon');
        expect(host.spawned[0]).toContain('/cache/frodo/spotifyd');
        expect(created.status).toBe('running');
    });

    it('stop manda SIGTERM e o processo sai', async () => {
        const created = ready();
        await created.start();
        await created.stop();
        expect(host.last().signals).toEqual(['TERM']);
        expect(created.running).toBeFalse();
        expect(created.status).toBe('ready');
    });

    it('stop manda SIGKILL se o SIGTERM não bastar em 3 s', async () => {
        const once = spyOn(Timer.prototype, 'once').and.callFake((ms: number, callback: () => void) => {
            if (ms === 3000) callback();
        });
        const created = ready();
        await created.start();
        host.last().exitOnTerm = false;
        await created.stop();
        expect(host.last().signals).toEqual(['TERM', 'KILL']);
        once.and.callThrough();
    });

    it('destroy sempre encerra o filho', async () => {
        const created = ready();
        await created.start();
        created.destroy();
        service = null;
        expect(host.last().signals).toContain('TERM');
        expect(host.destroyed).toBeTrue();
    });

    it('destroy mata o filho que ignora o SIGTERM', async () => {
        const once = spyOn(Timer.prototype, 'once').and.callFake((ms: number, callback: () => void) => {
            if (ms === 3000) callback();
        });
        const created = ready();
        await created.start();
        host.last().exitOnTerm = false;
        created.destroy();
        service = null;
        expect(host.last().signals).toEqual(['TERM', 'KILL']);
        once.and.callThrough();
    });

    it('trocar para o app do Spotify desliga o player', async () => {
        const created = ready();
        await created.start();
        settings.spotifyPlayer = 'app';
        await settle(1);
        expect(created.running).toBeFalse();
    });

    it('saída sozinha vira crashed; duas em um minuto viram erro com o stderr e não religa', async () => {
        const created = ready();
        await created.start();
        host.last().handlers.onStderr('erro de áudio');
        host.last().exit();
        expect(created.status).toBe('crashed');
        now += 10_000;
        await created.start();
        host.last().exit();
        expect(created.status).toBe('failed');
        expect(created.error).toContain('erro de áudio');
        now += 10_000;
        expect(await created.start()).toBeFalse();
        expect(host.spawned.length).toBe(2);
        now += 60_000;
        expect(await created.start()).toBeTrue();
    });

    it('quando o Spotify recusa a chave das faixas, desliga e deixa de estar pronto', async () => {
        const created = ready();
        await created.start();
        host.last().handlers.onStderr('[ERROR librespot_core::audio_key] error audio key 0 1');
        await settle(1);
        expect(created.status).toBe('refused');
        expect(created.error).toContain('recusou');
        expect(created.running).toBeFalse();
        expect(created.ready).toBeFalse();
        expect(await created.start()).toBeFalse();
        expect(host.spawned.length).toBe(1);
        await created.remove();
        expect(created.status).toBe('missing');
    });

    it('desliga por ociosidade depois dos minutos configurados sem tocar', async () => {
        let tick: () => void = () => undefined;
        spyOn(Timer.prototype, 'every').and.callFake((_seconds: number, callback: () => void) => {
            tick = callback;
        });
        settings.spotifydIdleMinutes = 5;
        const created = ready();
        await created.start();
        host.playing = true;
        now += 10 * 60_000;
        tick();
        await settle(1);
        expect(created.running).toBeTrue();
        host.playing = false;
        now += 4 * 60_000;
        tick();
        await settle(1);
        expect(created.running).toBeTrue();
        now += 60_000;
        tick();
        await settle(1);
        expect(created.running).toBeFalse();
    });

    it('remover desliga, apaga binário e login', async () => {
        const created = ready();
        await created.start();
        await created.remove();
        expect(host.last().alive).toBeFalse();
        expect(host.removed).toBe(1);
        expect(created.status).toBe('missing');
    });
});
