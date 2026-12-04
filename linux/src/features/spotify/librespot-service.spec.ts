import {LibrespotService} from './librespot-service.js';
import type {LibrespotChild, LibrespotChildHandlers, LibrespotHost} from './librespot-client.types.js';
import {LIBRESPOT_SHA256, LIBRESPOT_VERSION} from './librespot.const.js';
import {settle} from '../../../tests/fixtures.js';
import {Timer} from '../../shared/timer.js';

class FakeChild implements LibrespotChild {
    signals: string[] = [];
    alive = true;

    constructor(readonly handlers: LibrespotChildHandlers) {}

    terminate(): void {
        this.signals.push('TERM');
        this.exit();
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
    opened: string[] = [];
    spawned: string[][] = [];
    children: FakeChild[] = [];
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

    spawn(argv: string[], handlers: LibrespotChildHandlers): LibrespotChild {
        this.spawned.push(argv);
        const child = new FakeChild(handlers);
        this.children.push(child);
        return child;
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
    let host: FakeHost;
    let now: number;
    let service: LibrespotService | null;
    let ticks: Map<number, () => void>;

    function create(): LibrespotService {
        service = new LibrespotService({host, now: () => now});
        return service;
    }

    function signedIn(): LibrespotService {
        host.installed = true;
        host.credentials = true;
        return create();
    }

    function tick(seconds: number): void {
        const callback = ticks.get(seconds);
        if (callback === undefined) throw new Error(`nenhum timer de ${String(seconds)} s`);
        callback();
    }

    beforeEach(() => {
        host = new FakeHost();
        now = 1_000_000;
        service = null;
        ticks = new Map();
        spyOn(Timer.prototype, 'every').and.callFake((seconds: number, callback: () => void) => {
            ticks.set(seconds, callback);
        });
    });

    afterEach(() => {
        service?.destroy();
    });

    it('sem binário fica missing; com binário e sem login, signed-out; com login, ready', () => {
        expect(create().status).toBe('missing');
        service?.destroy();
        host.pathBinary = '/usr/bin/go-librespot';
        const fromPath = create();
        expect(fromPath.status).toBe('signed-out');
        expect(fromPath.removable).toBeFalse();
        service?.destroy();
        host.credentials = true;
        expect(create().status).toBe('ready');
    });

    it('instala conferindo o SHA-256 da release', async () => {
        const created = create();
        expect(await created.install()).toBeTrue();
        expect(host.extracted).toEqual([LIBRESPOT_VERSION]);
        expect(created.status).toBe('signed-out');
        expect(created.error).toBeNull();
    });

    it('hash diferente não instala e avisa', async () => {
        host.hash = '0'.repeat(64);
        const created = create();
        expect(await created.install()).toBeFalse();
        expect(host.extracted).toEqual([]);
        expect(created.status).toBe('missing');
        expect(created.error).toContain('assinatura');
    });

    it('processador sem asset fica unsupported', async () => {
        host.arch = 'riscv64';
        const created = create();
        expect(await created.install()).toBeFalse();
        expect(created.status).toBe('unsupported');
    });

    it('com login, liga direto com a API local', async () => {
        const created = signedIn();
        expect(await created.start()).toBeTrue();
        expect(created.status).toBe('running');
        expect(host.spawned[0]).toContain('server.port=43118');
        expect(await created.start()).toBeTrue();
        expect(host.spawned.length).toBe(1);
    });

    it('sem login, liga esperando o pareamento, abre o link uma vez e fica pronto ao gravar o login', async () => {
        host.installed = true;
        const created = create();
        expect(await created.start()).toBeTrue();
        expect(created.status).toBe('authenticating');
        const line =
            'level=info msg="to complete authentication visit https://spotify.com/pair?code=AB12 and, if prompted, enter code AB12"';
        host.last().handlers.onStderr(line);
        host.last().handlers.onStderr(line);
        expect(host.opened).toEqual(['https://spotify.com/pair?code=AB12']);
        created.reopenLogin();
        expect(host.opened.length).toBe(2);
        tick(1);
        expect(created.status).toBe('authenticating');
        host.credentials = true;
        tick(1);
        expect(created.status).toBe('running');
    });

    it('pareamento que não termina em 5 min desliga e avisa', async () => {
        host.installed = true;
        const created = create();
        await created.start();
        now += 5 * 60_000;
        tick(1);
        await settle(2);
        expect(host.last().signals).toEqual(['TERM']);
        expect(created.status).toBe('signed-out');
        expect(created.error).toContain('login');
    });

    it('desliga 5 min depois de a aba sair de vista, nunca enquanto ela está à vista', async () => {
        const created = signedIn();
        created.hold(true);
        await created.start();
        now += 60 * 60_000;
        tick(60);
        expect(created.running).toBeTrue();
        created.hold(false);
        now += 4 * 60_000;
        tick(60);
        expect(created.running).toBeTrue();
        now += 60_000;
        tick(60);
        await settle(1);
        expect(created.running).toBeFalse();
        expect(created.status).toBe('ready');
    });

    it('duas quedas em um minuto viram erro com o fim do log', async () => {
        const created = signedIn();
        await created.start();
        host.last().handlers.onStderr('linha final');
        host.last().exit();
        expect(created.status).toBe('crashed');
        expect(await created.start()).toBeTrue();
        host.last().exit();
        expect(created.status).toBe('failed');
        expect(created.error).toContain('linha final');
        expect(await created.start()).toBeFalse();
    });

    it('remover desliga, apaga e volta para missing', async () => {
        const created = signedIn();
        await created.start();
        await created.remove();
        expect(host.removed).toBe(1);
        expect(created.running).toBeFalse();
        expect(created.status).toBe('missing');
    });

    it('destroy encerra o processo', async () => {
        const created = signedIn();
        await created.start();
        const child = host.last();
        created.destroy();
        service = null;
        expect(child.signals).toEqual(['TERM']);
        expect(host.destroyed).toBeTrue();
    });
});
