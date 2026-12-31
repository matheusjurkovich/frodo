import {Disposables} from '../../shared/disposables.js';
import {Emitter} from '../../shared/emitter.js';
import {Timer} from '../../shared/timer.js';
import type {FrodoSettings} from '../../settings/frodo-settings.js';
import type {SoloistChild, SoloistHost, SoloistSocket} from './soloist-client.types.js';
import {
    DOWNLOAD_FAILED,
    EXPIRED,
    GAVE_UP,
    IDLE_CHECK_SECONDS,
    INSTALL_FAILED,
    KEY_FAILED,
    STOP_GRACE_MS,
    UNSUPPORTED,
} from './soloist-service.const.js';
import type {SoloistServiceDependencies, SoloistServiceEvents, SoloistStatus} from './soloist-service.types.js';
import {
    assetUrl,
    controlMessages,
    idleExpired,
    isExpired,
    keepLines,
    lineEvent,
    recentExits,
    recordExit,
    runArgs,
    setupKeyArgs,
} from './soloist.js';
import {DEVICE_NAME, EXIT_LIMIT, EXPIRED_EXIT_CODE} from './soloist.const.js';
import type {SoloistCommand} from './soloist.types.js';

export class SoloistService extends Emitter<SoloistServiceEvents> {
    readonly deviceName = DEVICE_NAME;
    readonly #settings: FrodoSettings;
    readonly #host: SoloistHost;
    readonly #now: () => number;
    readonly #disposables = new Disposables();
    readonly #idleTimer = this.#disposables.own(new Timer());
    #status: SoloistStatus = 'missing';
    #error: string | null = null;
    #progress = 0;
    #child: SoloistChild | null = null;
    #socket: SoloistSocket | null = null;
    #opening = false;
    #stopping: Promise<void> | null = null;
    #stopped: SoloistChild | null = null;
    #exits: number[] = [];
    #log: string[] = [];
    #playing = false;
    #lastActive = 0;
    #destroyed = false;

    constructor({settings, host, now}: SoloistServiceDependencies) {
        super();
        this.#settings = settings;
        this.#host = host;
        this.#now = now ?? Date.now;
        this.#status = this.#idleStatus();
    }

    get status(): SoloistStatus {
        return this.#status;
    }

    get error(): string | null {
        return this.#error;
    }

    get progress(): number {
        return this.#progress;
    }

    get log(): readonly string[] {
        return this.#log;
    }

    get version(): string | null {
        return this.#host.installedVersion();
    }

    get removable(): boolean {
        return this.#host.ownBinary();
    }

    get ready(): boolean {
        return this.#host.binary() !== null && this.#host.hasApiKey() && this.#host.hasSession() && this.#status !== 'failed';
    }

    get running(): boolean {
        return this.#child !== null;
    }

    #gone(): boolean {
        return this.#destroyed;
    }

    #set(status: SoloistStatus, error: string | null = null): void {
        this.#status = status;
        this.#error = error;
        this.emit('changed');
    }

    #idleStatus(): SoloistStatus {
        if (this.#host.binary() === null) return 'missing';
        if (!this.#host.hasApiKey()) return 'no-key';
        return this.#host.hasSession() ? 'ready' : 'unpaired';
    }

    refresh(): void {
        if (this.#child !== null || this.#status === 'installing') return;
        if (this.#status === 'failed' || this.#status === 'crashed' || this.#status === 'unsupported' || this.#status === 'expired') return;
        const next = this.#idleStatus();
        if (next !== this.#status) this.#set(next);
    }

    async install(): Promise<boolean> {
        if (this.#status === 'installing') return false;
        await this.stop();
        this.#progress = 0;
        this.#set('installing');
        const url = assetUrl(await this.#host.machine());
        if (this.#gone()) return false;
        if (url === null) {
            this.#set('unsupported', UNSUPPORTED);
            return false;
        }
        const bytes = await this.#host.download(url, fraction => {
            this.#progress = fraction;
            this.emit('changed');
        });
        if (this.#gone()) return false;
        if (bytes === null) {
            this.#set(this.#idleStatus(), DOWNLOAD_FAILED);
            return false;
        }
        const version = await this.#host.install(bytes);
        if (this.#gone()) return false;
        this.#exits = [];
        this.#set(this.#idleStatus(), version === null ? INSTALL_FAILED : null);
        return version !== null;
    }

    async setApiKey(key: string): Promise<boolean> {
        const binary = this.#host.binary();
        const clean = key.trim();
        if (binary === null || clean === '') return false;
        await this.stop();
        const ok = await this.#host.saveApiKey(setupKeyArgs(binary, this.#host.dataDir), clean);
        if (this.#gone()) return false;
        this.#set(this.#idleStatus(), ok ? null : KEY_FAILED);
        return ok;
    }

    async start(): Promise<boolean> {
        if (this.#gone()) return false;
        if (this.#child !== null) return true;
        if (this.#stopping !== null) await this.#stopping;
        if (isExpired(this.#host.installedVersion(), this.#now())) {
            this.#set('expired', EXPIRED);
            return false;
        }
        const binary = this.#host.binary();
        if (binary === null || !this.#host.hasApiKey()) {
            this.#set(this.#idleStatus());
            return false;
        }
        if (recentExits(this.#exits, this.#now()).length >= EXIT_LIMIT) {
            this.#set('failed', this.#failure());
            return false;
        }
        const child = this.#host.spawn(runArgs(binary, this.#host.dataDir, this.#host.cacheDir), {
            onLine: line => {
                this.#onLine(line);
            },
            onExit: code => {
                this.#onExit(child, code);
            },
        });
        if (child === null) {
            this.#set(this.#idleStatus(), INSTALL_FAILED);
            return false;
        }
        this.#child = child;
        this.#playing = false;
        this.#lastActive = this.#now();
        this.#idleTimer.every(IDLE_CHECK_SECONDS, () => {
            this.#checkIdle();
        });
        this.#set('starting');
        return true;
    }

    #onLine(line: string): void {
        this.#log = keepLines(this.#log, line);
        const event = lineEvent(line);
        if (event === null || this.#child === null) return;
        if (event !== 'waiting') this.#openSocket();
        if (event === 'playing' || event === 'paused') {
            this.#playing = event === 'playing';
            this.#lastActive = this.#now();
            if (this.#status !== 'running') this.#set('running');
            return;
        }
        this.#set(event === 'waiting' ? 'pairing' : 'running');
    }

    #openSocket(): void {
        const child = this.#child;
        if (child === null || this.#socket !== null || this.#opening) return;
        this.#opening = true;
        let socket: SoloistSocket | null = null;
        void this.#host
            .openSocket(() => {
                if (socket !== null && this.#socket === socket) this.#socket = null;
            })
            .then(opened => {
                this.#opening = false;
                socket = opened;
                if (opened !== null && (this.#child !== child || this.#destroyed)) opened.close();
                else this.#socket = opened;
            });
    }

    #closeSocket(): void {
        this.#socket?.close();
        this.#socket = null;
    }

    control(command: SoloistCommand): boolean {
        const socket = this.#socket;
        if (socket === null) {
            this.#openSocket();
            return false;
        }
        if (controlMessages(command).every(text => socket.send(text))) return true;
        this.#closeSocket();
        this.#openSocket();
        return false;
    }

    #checkIdle(): void {
        if (this.#child === null || this.#playing || this.#status === 'pairing') return;
        if (idleExpired(this.#lastActive, this.#now(), this.#settings.soloistIdleMinutes)) void this.stop();
    }

    #failure(): string {
        const tail = this.#log.slice(-3).join('\n');
        return tail ? `${GAVE_UP}\n${tail}` : GAVE_UP;
    }

    #onExit(child: SoloistChild | null, code: number): void {
        if (child === null || this.#child !== child) return;
        this.#child = null;
        this.#playing = false;
        this.#closeSocket();
        this.#idleTimer.stop();
        if (this.#destroyed) return;
        if (this.#stopped === child) {
            this.#stopped = null;
            this.#set(this.#idleStatus());
            return;
        }
        if (code === EXPIRED_EXIT_CODE) {
            this.#set('expired', EXPIRED);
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
        this.#closeSocket();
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
