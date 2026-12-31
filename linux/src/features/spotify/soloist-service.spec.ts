import {SoloistService} from './soloist-service.js';
import type {SoloistChild, SoloistChildHandlers, SoloistHost, SoloistSocket} from './soloist-client.types.js';
import {createSettings, settle, inLanguage} from '../../../tests/fixtures.js';
import type {FrodoSettings} from '../../settings/frodo-settings.js';
import {Timer} from '../../shared/timer.js';

const FRESH = 'soloist 2.0.0.5 build 1 (20261204) (g) (linux/x86_64)';
const NOW = Date.UTC(2026, 11, 10);

class FakeChild implements SoloistChild {
    signals: string[] = [];
    alive = true;

    constructor(readonly handlers: SoloistChildHandlers) {}

    terminate(): void {
        this.signals.push('TERM');
        this.exit(0);
    }

    kill(): void {
        this.signals.push('KILL');
        this.exit(-1);
    }

    exit(code: number): void {
        if (!this.alive) return;
        this.alive = false;
        this.handlers.onExit(code);
    }

    say(line: string): void {
        this.handlers.onLine(line);
    }
}

class FakeSocket implements SoloistSocket {
    sent: string[] = [];
    open = true;
    closed = 0;

    constructor(readonly onClose: () => void) {}

    send(text: string): boolean {
        if (!this.open) return false;
        this.sent.push(text);
        return true;
    }

    close(): void {
        this.closed++;
        this.open = false;
    }
}

class FakeHost implements SoloistHost {
    readonly dataDir = '/data/frodo/soloist';
    readonly cacheDir = '/cache/frodo/soloist';
    arch = 'x86_64';
    installed = false;
    pathBinary: string | null = null;
    version: string | null = FRESH;
    apiKey = false;
    session = false;
    bytes: Uint8Array | null = new Uint8Array([1]);
    installs = 0;
    keys: {argv: string[]; key: string}[] = [];
    removed = 0;
    spawned: string[][] = [];
    children: FakeChild[] = [];
    destroyed = false;
    socketReady = true;
    sockets: FakeSocket[] = [];

    machine(): Promise<string> {
        return Promise.resolve(this.arch);
    }

    binary(): string | null {
        return this.installed ? '/data/frodo/bin/soloist' : this.pathBinary;
    }

    ownBinary(): boolean {
        return this.installed;
    }

    installedVersion(): string | null {
        return this.installed ? this.version : null;
    }

    hasApiKey(): boolean {
        return this.apiKey;
    }

    hasSession(): boolean {
        return this.session;
    }

    download(_url: string, onProgress: (fraction: number) => void): Promise<Uint8Array | null> {
        onProgress(0.5);
        return Promise.resolve(this.bytes);
    }

    install(): Promise<string | null> {
        this.installs++;
        this.installed = true;
        this.version = FRESH;
        return Promise.resolve(FRESH);
    }

    saveApiKey(argv: string[], key: string): Promise<boolean> {
        this.keys.push({argv, key});
        this.apiKey = true;
        return Promise.resolve(true);
    }

    remove(): Promise<void> {
        this.removed++;
        this.installed = false;
        this.apiKey = false;
        this.session = false;
        return Promise.resolve();
    }

    spawn(argv: string[], handlers: SoloistChildHandlers): SoloistChild {
        this.spawned.push(argv);
        const child = new FakeChild(handlers);
        this.children.push(child);
        return child;
    }

    openSocket(onClose: () => void): Promise<SoloistSocket | null> {
        if (!this.socketReady) return Promise.resolve(null);
        const socket = new FakeSocket(onClose);
        this.sockets.push(socket);
        return Promise.resolve(socket);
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

describe('SoloistService', () => {
    let settings: FrodoSettings;
    let host: FakeHost;
    let now: number;
    let service: SoloistService | null;
    let idleTick: (() => void) | null;

    function create(): SoloistService {
        service = new SoloistService({settings, host, now: () => now});
        return service;
    }

    function paired(): SoloistService {
        host.installed = true;
        host.apiKey = true;
        host.session = true;
        return create();
    }

    beforeEach(() => {
        settings = createSettings();
        host = new FakeHost();
        now = NOW;
        service = null;
        idleTick = null;
        spyOn(Timer.prototype, 'every').and.callFake((_seconds: number, callback: () => void) => {
            idleTick = callback;
        });
    });

    afterEach(() => {
        service?.destroy();
    });

    it('estado segue o que falta: binário, chave, pareamento', () => {
        expect(create().status).toBe('missing');
        service?.destroy();
        host.installed = true;
        expect(create().status).toBe('no-key');
        service?.destroy();
        host.apiKey = true;
        const unpaired = create();
        expect(unpaired.status).toBe('unpaired');
        expect(unpaired.ready).toBeFalse();
        service?.destroy();
        host.session = true;
        const ready = create();
        expect(ready.status).toBe('ready');
        expect(ready.ready).toBeTrue();
    });

    it('instala baixando do servidor do Spotify', async () => {
        const created = create();
        expect(await created.install()).toBeTrue();
        expect(host.installs).toBe(1);
        expect(created.status).toBe('no-key');
    });

    it('download que falha avisa e não instala', async () => {
        host.bytes = null;
        const created = create();
        expect(await created.install()).toBeFalse();
        expect(created.status).toBe('missing');
        expect(created.error).toContain('baixar');
        expect(inLanguage('en', () => created.error)).toBe('Could not download the player. Check your connection and try again.');
    });

    it('processador sem build fica unsupported', async () => {
        host.arch = 'riscv64';
        const created = create();
        expect(await created.install()).toBeFalse();
        expect(created.status).toBe('unsupported');
    });

    it('grava a chave pela entrada padrão, nunca por argumento', async () => {
        host.installed = true;
        const created = create();
        expect(await created.setApiKey('  spak_abc  ')).toBeTrue();
        expect(host.keys).toEqual([
            {argv: ['/data/frodo/bin/soloist', 'setup-api-key', '--data-dir', '/data/frodo/soloist'], key: 'spak_abc'},
        ]);
        expect(created.status).toBe('unpaired');
        expect(await created.setApiKey('   ')).toBeFalse();
    });

    it('parear liga, espera o app e fica pronto ao logar', async () => {
        host.installed = true;
        host.apiKey = true;
        const created = create();
        expect(await created.start()).toBeTrue();
        expect(created.status).toBe('starting');
        host.last().say('2026-12-04 16:44:21.812: waiting for login — connect to "frodo" from your Spotify app');
        expect(created.status).toBe('pairing');
        host.session = true;
        host.last().say('2026-12-04 16:45:25.334: logged in as ana');
        expect(created.status).toBe('running');
        expect(created.ready).toBeTrue();
    });

    it('logado, abre o websocket e manda os comandos por ele', async () => {
        const created = paired();
        expect(created.control({kind: 'pause'})).toBeFalse();
        expect(host.sockets).toEqual([]);
        await created.start();
        host.last().say('2026-12-04 16:45:25.334: logged in as ana');
        await settle(1);
        expect(host.sockets.length).toBe(1);
        expect(created.control({kind: 'volume', volume: 40})).toBeTrue();
        expect(host.sockets[0]?.sent).toEqual(['{"type":"command","command":"set_volume","volume":40}']);
        host.last().exit(1);
        expect(host.sockets[0]?.closed).toBe(1);
        expect(created.control({kind: 'pause'})).toBeFalse();
    });

    it('websocket que cai volta a abrir no próximo comando', async () => {
        const created = paired();
        host.socketReady = false;
        await created.start();
        host.last().say('2026-12-04 16:45:25.334: logged in as ana');
        await settle(1);
        expect(created.control({kind: 'next'})).toBeFalse();
        await settle(1);
        expect(host.sockets).toEqual([]);
        host.socketReady = true;
        expect(created.control({kind: 'next'})).toBeFalse();
        await settle(1);
        const first = host.sockets[0];
        first?.onClose();
        first?.close();
        expect(created.control({kind: 'next'})).toBeFalse();
        await settle(1);
        expect(host.sockets.length).toBe(2);
        expect(created.control({kind: 'next'})).toBeTrue();
    });

    it('sem chave não liga', async () => {
        host.installed = true;
        const created = create();
        expect(await created.start()).toBeFalse();
        expect(host.spawned).toEqual([]);
        expect(created.status).toBe('no-key');
    });

    it('build expirado não liga nem baixa sozinho: espera o Atualizar', async () => {
        const created = paired();
        host.version = 'soloist 2.0.0.5 build 1 (20260901) (g) (linux/x86_64)';
        expect(await created.start()).toBeFalse();
        expect(created.status).toBe('expired');
        expect(host.installs).toBe(0);
        expect(host.spawned).toEqual([]);
        expect(await created.install()).toBeTrue();
        expect(created.status).toBe('ready');
        expect(await created.start()).toBeTrue();
    });

    it('depois de destruído não liga o player', async () => {
        const created = paired();
        created.destroy();
        expect(await created.start()).toBeFalse();
        expect(host.spawned).toEqual([]);
    });

    it('build expirado sai com código 10 e pede atualização', async () => {
        const created = paired();
        await created.start();
        host.last().exit(10);
        expect(created.status).toBe('expired');
        expect(created.error).toContain('expirou');
    });

    it('desliga parado depois dos minutos configurados, nunca tocando', async () => {
        settings.soloistIdleMinutes = 15;
        const created = paired();
        await created.start();
        host.last().say('2026-12-04 16:45:26.608: playing spotify:track:1 "A" by "B" [0:00 / 3:00]');
        now += 60 * 60_000;
        idleTick?.();
        expect(created.running).toBeTrue();
        host.last().say('2026-12-04 17:45:26.608: paused spotify:track:1 "A" by "B" [1:00 / 3:00]');
        now += 14 * 60_000;
        idleTick?.();
        expect(created.running).toBeTrue();
        now += 60_000;
        idleTick?.();
        await settle(1);
        expect(created.running).toBeFalse();
        expect(created.status).toBe('ready');
    });

    it('duas quedas em um minuto viram erro com o fim do log', async () => {
        const created = paired();
        await created.start();
        host.last().say('linha final');
        host.last().exit(1);
        expect(created.status).toBe('crashed');
        expect(await created.start()).toBeTrue();
        host.last().exit(1);
        expect(created.status).toBe('failed');
        expect(created.error).toContain('linha final');
        expect(inLanguage('en', () => created.error)).toBe('The player stopped twice in a row.\nlinha final');
        expect(await created.start()).toBeFalse();
    });

    it('remover desliga, apaga e volta para missing', async () => {
        const created = paired();
        await created.start();
        await created.remove();
        expect(host.removed).toBe(1);
        expect(created.running).toBeFalse();
        expect(created.status).toBe('missing');
    });

    it('destroy encerra o processo', async () => {
        const created = paired();
        await created.start();
        const child = host.last();
        created.destroy();
        service = null;
        expect(child.signals).toEqual(['TERM']);
        expect(host.destroyed).toBeTrue();
    });
});
