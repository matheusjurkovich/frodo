import {LibrespotService} from './librespot-service.js';
import type {LibrespotChild, LibrespotChildHandlers, LibrespotHost} from './librespot-client.types.js';
import {LIBRESPOT_SHA256, LIBRESPOT_VERSION} from './librespot.const.js';
import {createSettings, settle} from '../../../tests/fixtures.js';
import type {FrodoSettings} from '../../settings/frodo-settings.js';
import {Timer} from '../../shared/timer.js';

class FakeChild implements LibrespotChild {
    signals: string[] = [];
    alive = true;
    exitOnTerm = true;

    constructor(readonly handlers: LibrespotChildHandlers) {}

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

class FakeHost implements LibrespotHost {
    readonly configDir = '/config/frodo/librespot';
    arch = 'x86_64';
    installed = false;
    pathBinary: string | null = null;
    credentials = false;
    bytes: Uint8Array | null = new Uint8Array([1, 2, 3]);
    hash = LIBRESPOT_SHA256.x86_64;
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
        return this.installed ? '/data/frodo/bin/go-librespot' : this.pathBinary;
    }

    ownBinary(): boolean {
        return this.installed;
    }

    installedVersion(): string | null {
        return this.installed ? LIBRESPOT_VERSION : null;
    }

    hasCredentials(): boolean {
        return this.credentials;
    }

    download(_url: string, onProgress: (fraction: number) => void): Promise<Uint8Array | null> {
        onProgress(0.5);
        return Promise.resolve(this.bytes);
    }

    sha256(): string {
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

    spawn(argv: string[], handlers: LibrespotChildHandlers): LibrespotChild {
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

describe('LibrespotService', () => {
    let settings: FrodoSettings;
    let host: FakeHost;
    let now: number;
    let service: LibrespotService | null;

    function create(): LibrespotService {
        service = new LibrespotService({settings, host, now: () => now});
        return service;
    }

    function ready(): LibrespotService {
        host.installed = true;
        host.credentials = true;
        return create();
    }

    beforeEach(() => {
        settings = createSettings();
        settings.spotifyPlayer = 'librespot';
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
        host.pathBinary = '/usr/bin/librespot';
        const fromPath = create();
        expect(fromPath.status).toBe('signed-out');
        expect(fromPath.removable).toBeFalse();
    });

    it('instala conferindo o SHA-512 da release', async () => {
        const created = create();
        expect(await created.install()).toBeTrue();
        expect(host.extracted).toEqual([LIBRESPOT_VERSION]);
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

    it('login do player abre o endereço que o librespot imprime e fica pronto', async () => {
        host.installed = true;
        host.authLines = [
            'running go-librespot',
            'to complete authentication visit https://spotify.com/pair?code=AB12 and, if prompted, enter code AB12',
            'https://spotify.com/pair?code=CD34',
        ];
        const created = create();
        expect(await created.authenticate()).toBeTrue();
        expect(host.opened).toEqual(['https://spotify.com/pair?code=AB12']);
        expect(created.status).toBe('ready');
        expect(created.ready).toBeTrue();
    });

    it('nada liga sem pedido', async () => {
        ready();
        await settle(5);
        expect(host.spawned).toEqual([]);
    });

    it('start liga o librespot com os argumentos do frodo uma vez só', async () => {
        const created = ready();
        expect(await created.start()).toBeTrue();
        expect(await created.start()).toBeTrue();
        expect(host.spawned.length).toBe(1);
        expect(host.spawned[0]).toContain('--config_dir');
        expect(host.spawned[0]).toContain('/config/frodo/librespot');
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

    it('uma faixa recusada não derruba o player', async () => {
        const created = ready();
        await created.start();
        host.last().handlers.onStderr('level=warn msg="failed retrieving audio key: failed retrieving aes key with code 1"');
        await settle(1);
        expect(created.status).toBe('running');
    });

    it('quando o Spotify recusa a chave de várias faixas, desliga e deixa de estar pronto', async () => {
        const created = ready();
        await created.start();
        for (let i = 0; i < 3; i++)
            host.last().handlers.onStderr('level=warn msg="failed retrieving audio key: failed retrieving aes key with code 1"');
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
        settings.librespotIdleMinutes = 5;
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
