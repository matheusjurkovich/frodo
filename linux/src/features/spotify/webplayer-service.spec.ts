import {WebPlayerService} from './webplayer-service.js';
import type {WebPlayerChild, WebPlayerHost, WebPlayerServeHandlers} from './webplayer-client.types.js';
import {createSettings, settle} from '../../../tests/fixtures.js';
import type {FrodoSettings} from '../../settings/frodo-settings.js';
import {Timer} from '../../shared/timer.js';

class FakeChild implements WebPlayerChild {
    signals: string[] = [];
    alive = true;
    exitOnTerm = true;

    constructor(readonly onExit: () => void) {}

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
        this.onExit();
    }
}

class FakeHost implements WebPlayerHost {
    readonly profileDir = '/cache/frodo/webplayer';
    path: string | null = '/usr/bin/google-chrome';
    handlers: WebPlayerServeHandlers | null = null;
    page = '';
    serving = false;
    spawned: string[][] = [];
    children: FakeChild[] = [];
    destroyed = false;

    browser(): string | null {
        return this.path;
    }

    serve(page: string, handlers: WebPlayerServeHandlers): string {
        this.page = page;
        this.handlers = handlers;
        this.serving = true;
        return 'http://127.0.0.1:4000/segredo/';
    }

    stopServing(): void {
        this.serving = false;
    }

    spawn(argv: string[], onExit: () => void): WebPlayerChild {
        this.spawned.push(argv);
        const child = new FakeChild(onExit);
        this.children.push(child);
        return child;
    }

    send(query: string): void {
        this.handlers?.onEvent(query);
    }

    last(): FakeChild {
        const child = this.children.at(-1);
        if (child === undefined) throw new Error('nenhum processo');
        return child;
    }

    destroy(): void {
        this.destroyed = true;
    }
}

describe('WebPlayerService', () => {
    let settings: FrodoSettings;
    let host: FakeHost;
    let now: number;
    let token: string | null;
    let service: WebPlayerService | null;

    function create(): WebPlayerService {
        service = new WebPlayerService({settings, host, token: () => Promise.resolve(token), now: () => now});
        return service;
    }

    async function started(): Promise<WebPlayerService> {
        const created = create();
        const start = created.start();
        await settle(1);
        host.send('kind=ready');
        expect(await start).toBeTrue();
        return created;
    }

    beforeEach(() => {
        settings = createSettings();
        settings.spotifyPlayer = 'browser';
        host = new FakeHost();
        now = 1_000_000;
        token = 'token-de-acesso';
        service = null;
    });

    afterEach(() => {
        service?.destroy();
    });

    it('sem Chrome fica missing e não fica pronto', async () => {
        host.path = null;
        const created = create();
        expect(created.status).toBe('missing');
        expect(created.ready).toBeFalse();
        expect(await created.start()).toBeFalse();
        expect(host.spawned).toEqual([]);
    });

    it('liga o Chrome sem janela e só responde quando o player do Spotify fica pronto', async () => {
        const created = await started();
        expect(host.spawned.length).toBe(1);
        expect(host.spawned[0]).toContain('--headless=new');
        expect(host.spawned[0]?.at(-1)).toBe('http://127.0.0.1:4000/segredo/');
        expect(host.handlers?.token()).toBe('token-de-acesso');
        expect(created.status).toBe('running');
        expect(await created.start()).toBeTrue();
        expect(host.spawned.length).toBe(1);
    });

    it('sem login não liga o Chrome', async () => {
        token = null;
        const created = create();
        expect(await created.start()).toBeFalse();
        expect(host.spawned).toEqual([]);
        expect(created.status).toBe('failed');
        expect(created.ready).toBeFalse();
    });

    it('erro de conta do SDK desliga, avisa e deixa de estar pronto até tentar de novo', async () => {
        const created = create();
        const start = created.start();
        await settle(1);
        host.send('kind=error&reason=authentication&message=Invalid+token+scopes.');
        expect(await start).toBeFalse();
        expect(host.last().alive).toBeFalse();
        expect(host.serving).toBeFalse();
        expect(created.status).toBe('failed');
        expect(created.error).toContain('Invalid token scopes.');
        expect(created.ready).toBeFalse();
        created.retry();
        expect(created.status).toBe('ready');
        expect(created.error).toBeNull();
    });

    it('token sem o escopo de streaming pede reconectar sem ligar o Chrome', async () => {
        service = new WebPlayerService({
            settings,
            host,
            token: () => Promise.resolve(token),
            missingScopes: required => [...required],
            now: () => now,
        });
        expect(await service.start()).toBeFalse();
        expect(host.spawned).toEqual([]);
        expect(service.error).toContain('Reconectar');
    });

    it('Chrome que fecha sozinho vira falha', async () => {
        const created = await started();
        host.last().exit();
        expect(created.running).toBeFalse();
        expect(created.status).toBe('failed');
    });

    it('stop manda SIGTERM, para a página e volta a pronto', async () => {
        const created = await started();
        await created.stop();
        expect(host.last().signals).toEqual(['TERM']);
        expect(host.serving).toBeFalse();
        expect(created.status).toBe('ready');
    });

    it('trocar de opção desliga o Chrome', async () => {
        const created = await started();
        settings.spotifyPlayer = 'app';
        await settle(1);
        expect(created.running).toBeFalse();
    });

    it('desliga por ociosidade e renova o token a cada volta', async () => {
        let tick: () => void = () => undefined;
        spyOn(Timer.prototype, 'every').and.callFake((_seconds: number, callback: () => void) => {
            tick = callback;
        });
        settings.spotifydIdleMinutes = 5;
        const created = await started();
        host.send('kind=state&playing=true');
        token = 'token-novo';
        now += 4 * 60_000;
        tick();
        await settle(2);
        expect(host.handlers?.token()).toBe('token-novo');
        expect(created.running).toBeTrue();
        now += 60_000;
        tick();
        await settle(2);
        expect(created.running).toBeFalse();
    });

    it('destroy encerra o Chrome', async () => {
        const created = await started();
        created.destroy();
        service = null;
        expect(host.last().signals).toContain('TERM');
        expect(host.destroyed).toBeTrue();
    });
});
