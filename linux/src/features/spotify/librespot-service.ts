import {Disposables} from '../../shared/disposables.js';
import {Emitter} from '../../shared/emitter.js';
import {Timer} from '../../shared/timer.js';
import type {LibrespotChild, LibrespotHost} from './librespot-client.types.js';
import {
    AUTH_CHECK_SECONDS,
    AUTH_FAILED,
    AUTH_TIMEOUT_MS,
    DOWNLOAD_FAILED,
    EXTRACT_FAILED,
    GAVE_UP,
    HASH_MISMATCH,
    IDLE_CHECK_SECONDS,
    STOP_GRACE_MS,
    UNSUPPORTED,
} from './librespot-service.const.js';
import type {LibrespotServiceDependencies, LibrespotServiceEvents, LibrespotStatus} from './librespot-service.types.js';
import {assetFor, authUrl, idleExpired, keepLines, recentExits, recordExit, runArgs, sha256Matches} from './librespot.js';
import {DEVICE_NAME, EXIT_LIMIT, IDLE_MINUTES, LIBRESPOT_VERSION} from './librespot.const.js';

export class LibrespotService extends Emitter<LibrespotServiceEvents> {
    readonly deviceName = DEVICE_NAME;
    readonly #host: LibrespotHost;
    readonly #now: () => number;
    readonly #disposables = new Disposables();
    readonly #idleTimer = this.#disposables.own(new Timer());
    readonly #authTimer = this.#disposables.own(new Timer());
    #status: LibrespotStatus = 'missing';
    #error: string | null = null;
    #progress = 0;
    #child: LibrespotChild | null = null;
    #stopping: Promise<void> | null = null;
    #stopped: LibrespotChild | null = null;
    #exits: number[] = [];
    #stderr: string[] = [];
    #loginUrl: string | null = null;
    #authSince = 0;
    #held = false;
    #lastHeld = 0;
    #destroyed = false;

    constructor({host, now}: LibrespotServiceDependencies) {
        super();
        this.#host = host;
        this.#now = now ?? Date.now;
        this.#status = this.#idleStatus();
    }

    get status(): LibrespotStatus {
        return this.#status;
    }

    get error(): string | null {
        return this.#error;
    }

    get progress(): number {
        return this.#progress;
    }

    get stderr(): readonly string[] {
        return this.#stderr;
    }

    get version(): string | null {
        return this.#host.ownBinary() ? (this.#host.installedVersion() ?? LIBRESPOT_VERSION) : null;
    }

    get removable(): boolean {
        return this.#host.ownBinary();
    }

    get running(): boolean {
        return this.#child !== null;
    }

    #gone(): boolean {
        return this.#destroyed;
    }

    #set(status: LibrespotStatus, error: string | null = null): void {
        this.#status = status;
        this.#error = error;
        this.emit('changed');
    }

    #idleStatus(): LibrespotStatus {
        if (this.#host.binary() === null) return 'missing';
        return this.#host.hasCredentials() ? 'ready' : 'signed-out';
    }

    refresh(): void {
        if (this.#child !== null || this.#status === 'installing') return;
        if (this.#status === 'failed' || this.#status === 'crashed' || this.#status === 'unsupported') return;
        const next = this.#idleStatus();
        if (next !== this.#status) this.#set(next);
    }

    async install(): Promise<boolean> {
        if (this.#status === 'installing') return false;
        this.#progress = 0;
        this.#set('installing');
        const asset = assetFor(await this.#host.machine());
        if (this.#gone()) return false;
        if (asset === null) {
            this.#set('unsupported', UNSUPPORTED);
            return false;
        }
        const bytes = await this.#host.download(asset.url, fraction => {
            this.#progress = fraction;
            this.emit('changed');
        });
        if (this.#gone()) return false;
        if (bytes === null) {
            this.#set(this.#idleStatus(), DOWNLOAD_FAILED);
            return false;
        }
        if (!sha256Matches(this.#host.sha256(bytes), asset.sha256)) {
            this.#set(this.#idleStatus(), HASH_MISMATCH);
            return false;
        }
        const ok = await this.#host.extract(bytes, LIBRESPOT_VERSION);
        if (this.#gone()) return false;
        this.#set(this.#idleStatus(), ok ? null : EXTRACT_FAILED);
        return ok;
    }

    hold(on: boolean): void {
        this.#held = on;
        this.#lastHeld = this.#now();
    }

    reopenLogin(): void {
        if (this.#status === 'authenticating' && this.#loginUrl !== null) this.#host.openUri(this.#loginUrl);
    }

    async start(): Promise<boolean> {
        if (this.#gone()) return false;
        if (this.#child !== null) return true;
        if (this.#stopping !== null) await this.#stopping;
        const binary = this.#host.binary();
        if (binary === null) {
            this.#set(this.#idleStatus());
            return false;
        }
        if (recentExits(this.#exits, this.#now()).length >= EXIT_LIMIT) {
            this.#set('failed', this.#failure());
            return false;
        }
        this.#loginUrl = null;
        const child = this.#host.spawn(runArgs(binary, this.#host.configDir), {
            onStderr: line => {
                this.#stderr = keepLines(this.#stderr, line);
                const url = authUrl(line);
                if (url === null || this.#loginUrl !== null) return;
                this.#loginUrl = url;
                if (this.#status === 'authenticating') this.#host.openUri(url);
            },
            onExit: () => {
                this.#onExit(child);
            },
        });
        if (child === null) {
            this.#set(this.#idleStatus(), EXTRACT_FAILED);
            return false;
        }
        this.#child = child;
        this.#lastHeld = this.#now();
        this.#idleTimer.every(IDLE_CHECK_SECONDS, () => {
            this.#checkIdle();
        });
        if (this.#host.hasCredentials()) {
            this.#set('running');
            return true;
        }
        this.#authSince = this.#now();
        this.#authTimer.every(AUTH_CHECK_SECONDS, () => {
            this.#checkAuth();
        });
        this.#set('authenticating');
        return true;
    }

    #checkAuth(): void {
        if (this.#status !== 'authenticating') {
            this.#authTimer.stop();
            return;
        }
        if (this.#host.hasCredentials()) {
            this.#authTimer.stop();
            this.#set('running');
            return;
        }
        if (this.#now() - this.#authSince < AUTH_TIMEOUT_MS) return;
        this.#authTimer.stop();
        void this.stop().then(() => {
            if (!this.#destroyed) this.#set(this.#idleStatus(), AUTH_FAILED);
        });
    }

    #checkIdle(): void {
        if (this.#child === null || this.#held || this.#status === 'authenticating') return;
        if (idleExpired(this.#lastHeld, this.#now(), IDLE_MINUTES)) void this.stop();
    }

    #failure(): string {
        const tail = this.#stderr.slice(-3).join('\n');
        return tail ? `${GAVE_UP}\n${tail}` : GAVE_UP;
    }

    #onExit(child: LibrespotChild | null): void {
        if (child === null || this.#child !== child) return;
        this.#child = null;
        this.#idleTimer.stop();
        this.#authTimer.stop();
        if (this.#destroyed) return;
        if (this.#stopped === child) {
            this.#stopped = null;
            this.#set(this.#idleStatus());
            return;
        }
        const record = recordExit(this.#exits, this.#now());
        this.#exits = record.exits;
        if (record.giveUp) this.#set('failed', this.#failure());
        else this.#set('crashed');
    }

    stop(): Promise<void> {
        const child = this.#child;
        if (child === null) return Promise.resolve();
        if (this.#stopping !== null) return this.#stopping;
        this.#stopped = child;
        this.#stopping = new Promise<void>(resolve => {
            const kill = new Timer();
            const off = this.on('changed', () => {
                if (this.#child !== null) return;
                kill.stop();
                off();
                resolve();
            });
            child.terminate();
            if (this.#child === null) return;
            kill.once(STOP_GRACE_MS, () => {
                child.kill();
            });
        }).finally(() => {
            this.#stopping = null;
        });
        return this.#stopping;
    }

    async remove(): Promise<void> {
        await this.stop();
        await this.#host.remove();
        this.#exits = [];
        if (this.#destroyed) return;
        this.#set(this.#idleStatus());
    }

    destroy(): void {
        this.#destroyed = true;
        const child = this.#child;
        this.#child = null;
        if (child !== null) {
            child.terminate();
            new Timer().once(STOP_GRACE_MS, () => {
                child.kill();
            });
        }
        this.#disposables.dispose();
        this.#host.destroy();
        this.clearListeners();
    }
}
