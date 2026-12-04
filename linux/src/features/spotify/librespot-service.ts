import {Disposables} from '../../shared/disposables.js';
import {Emitter} from '../../shared/emitter.js';
import {Timer} from '../../shared/timer.js';
import type {FrodoSettings} from '../../settings/frodo-settings.js';
import type {LibrespotChild, LibrespotHost} from './librespot-client.types.js';
import {
    AUTH_FAILED,
    DOWNLOAD_FAILED,
    EXTRACT_FAILED,
    GAVE_UP,
    HASH_MISMATCH,
    REFUSED,
    IDLE_CHECK_SECONDS,
    STOP_GRACE_MS,
    UNSUPPORTED,
} from './librespot-service.const.js';
import type {LibrespotServiceDependencies, LibrespotServiceEvents, LibrespotStatus} from './librespot-service.types.js';
import {assetFor, authUrl, idleExpired, isKeyRefused, keepLines, recentExits, recordExit, runArgs, sha256Matches} from './librespot.js';
import {DEVICE_NAME, EXIT_LIMIT, KEY_REFUSED_LIMIT, LIBRESPOT_VERSION} from './librespot.const.js';

export class LibrespotService extends Emitter<LibrespotServiceEvents> {
    readonly deviceName = DEVICE_NAME;
    readonly #settings: FrodoSettings;
    readonly #host: LibrespotHost;
    readonly #now: () => number;
    readonly #disposables = new Disposables();
    readonly #idleTimer = this.#disposables.own(new Timer());
    #status: LibrespotStatus = 'missing';
    #error: string | null = null;
    #progress = 0;
    #child: LibrespotChild | null = null;
    #stopping: Promise<void> | null = null;
    #stopped: LibrespotChild | null = null;
    #exits: number[] = [];
    #stderr: string[] = [];
    #lastActive = 0;
    #keyRefusals = 0;
    #refused = false;
    #destroyed = false;

    constructor({settings, host, now}: LibrespotServiceDependencies) {
        super();
        this.#settings = settings;
        this.#host = host;
        this.#now = now ?? Date.now;
        this.#disposables.add(
            settings.onChanged('spotify-player', () => {
                if (settings.spotifyPlayer !== 'librespot') void this.stop();
            }),
        );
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

    get ready(): boolean {
        return !this.#refused && this.#host.binary() !== null && this.#host.hasCredentials();
    }

    get running(): boolean {
        return this.#child !== null;
    }

    #gone(): boolean {
        return this.#destroyed;
    }

    #set(status: LibrespotStatus, error: string | null = null): void {
        this.#status = status;
        this.#error = status === 'refused' ? (error ?? REFUSED) : error;
        this.emit('changed');
    }

    #idleStatus(): LibrespotStatus {
        if (this.#refused) return 'refused';
        if (this.#host.binary() === null) return 'missing';
        return this.#host.hasCredentials() ? 'ready' : 'signed-out';
    }

    refresh(): void {
        if (this.#child !== null || this.#status === 'installing' || this.#status === 'authenticating') return;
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

    async authenticate(): Promise<boolean> {
        const binary = this.#host.binary();
        if (binary === null || this.#status === 'authenticating') return false;
        this.#set('authenticating');
        let opened = false;
        const ok = await this.#host.authenticate(runArgs(binary, this.#host.configDir), line => {
            const url = authUrl(line);
            if (url === null || opened) return;
            opened = true;
            this.#host.openUri(url);
        });
        if (this.#gone()) return false;
        const ready = ok && this.#host.hasCredentials();
        this.#set(this.#idleStatus(), ready ? null : AUTH_FAILED);
        return ready;
    }

    cancelAuthenticate(): void {
        if (this.#status !== 'authenticating') return;
        this.#host.cancelAuthenticate();
    }

    async start(): Promise<boolean> {
        if (this.#gone()) return false;
        if (this.#child !== null) return true;
        if (this.#stopping !== null) await this.#stopping;
        if (this.#refused) return false;
        const binary = this.#host.binary();
        if (binary === null || !this.#host.hasCredentials()) {
            this.#set(this.#idleStatus());
            return false;
        }
        if (recentExits(this.#exits, this.#now()).length >= EXIT_LIMIT) {
            this.#set('failed', this.#failure());
            return false;
        }
        this.#set('starting');
        this.#keyRefusals = 0;
        const child = this.#host.spawn(runArgs(binary, this.#host.configDir), {
            onStderr: line => {
                this.#stderr = keepLines(this.#stderr, line);
                if (!isKeyRefused(line)) return;
                this.#keyRefusals += 1;
                if (this.#keyRefusals >= KEY_REFUSED_LIMIT) this.#refuse();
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
        this.#lastActive = this.#now();
        this.#idleTimer.every(IDLE_CHECK_SECONDS, () => {
            void this.#checkIdle();
        });
        this.#set('running');
        return true;
    }

    #refuse(): void {
        if (this.#refused) return;
        this.#refused = true;
        this.#set('refused');
        void this.stop();
    }

    #failure(): string {
        const tail = this.#stderr.slice(-3).join('\n');
        return tail ? `${GAVE_UP}\n${tail}` : GAVE_UP;
    }

    #onExit(child: LibrespotChild | null): void {
        if (child === null || this.#child !== child) return;
        this.#child = null;
        this.#idleTimer.stop();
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

    async #checkIdle(): Promise<void> {
        const child = this.#child;
        if (child === null) return;
        if (await this.#host.isPlaying()) {
            this.#lastActive = this.#now();
            return;
        }
        if (child !== this.#child) return;
        if (idleExpired(this.#lastActive, this.#now(), this.#settings.librespotIdleMinutes)) void this.stop();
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
        this.#host.cancelAuthenticate();
        await this.#host.remove();
        this.#exits = [];
        this.#refused = false;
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
