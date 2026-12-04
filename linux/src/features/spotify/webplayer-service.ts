import {Disposables} from '../../shared/disposables.js';
import {Emitter} from '../../shared/emitter.js';
import {Timer} from '../../shared/timer.js';
import type {FrodoSettings} from '../../settings/frodo-settings.js';
import {idleExpired} from './spotifyd.js';
import {DEVICE_NAME} from './spotifyd.const.js';
import type {WebPlayerChild, WebPlayerHost} from './webplayer-client.types.js';
import {
    ERROR_TEXTS,
    EXITED,
    IDLE_CHECK_SECONDS,
    NEEDS_RECONNECT,
    NO_TOKEN,
    SERVE_FAILED,
    SPAWN_FAILED,
    START_TIMEOUT,
    START_TIMEOUT_MS,
    STOP_GRACE_MS,
} from './webplayer-service.const.js';
import type {WebPlayerServiceDependencies, WebPlayerServiceEvents, WebPlayerStatus} from './webplayer-service.types.js';
import {WEB_PLAYER_SCOPES} from './webplayer.const.js';
import {browserArgs, parseEvent, playerPage} from './webplayer.js';
import type {WebPlayerEvent} from './webplayer.types.js';

export class WebPlayerService extends Emitter<WebPlayerServiceEvents> {
    readonly deviceName = DEVICE_NAME;
    readonly #settings: FrodoSettings;
    readonly #host: WebPlayerHost;
    readonly #tokenSource: () => Promise<string | null>;
    readonly #missingScopes: (required: readonly string[]) => string[];
    readonly #now: () => number;
    readonly #disposables = new Disposables();
    readonly #idleTimer = this.#disposables.own(new Timer());
    readonly #startTimer = this.#disposables.own(new Timer());
    #status: WebPlayerStatus = 'missing';
    #error: string | null = null;
    #token: string | null = null;
    #child: WebPlayerChild | null = null;
    #stopped: WebPlayerChild | null = null;
    #starting: Promise<boolean> | null = null;
    #pending: ((ok: boolean) => void) | null = null;
    #stopping: Promise<void> | null = null;
    #lastActive = 0;
    #destroyed = false;

    constructor({settings, host, token, missingScopes, now}: WebPlayerServiceDependencies) {
        super();
        this.#settings = settings;
        this.#host = host;
        this.#tokenSource = token;
        this.#missingScopes = missingScopes ?? (() => []);
        this.#now = now ?? Date.now;
        this.#disposables.add(
            settings.onChanged('spotify-player', () => {
                if (settings.spotifyPlayer !== 'browser') void this.stop();
                else this.retry();
            }),
        );
        this.#status = this.#idleStatus();
    }

    get status(): WebPlayerStatus {
        return this.#status;
    }

    get error(): string | null {
        return this.#error;
    }

    get browser(): string | null {
        return this.#host.browser();
    }

    get ready(): boolean {
        return this.#status !== 'failed' && this.#host.browser() !== null;
    }

    get running(): boolean {
        return this.#child !== null;
    }

    #gone(): boolean {
        return this.#destroyed;
    }

    #idleStatus(): WebPlayerStatus {
        return this.#host.browser() === null ? 'missing' : 'ready';
    }

    #set(status: WebPlayerStatus, error: string | null = null): void {
        this.#status = status;
        this.#error = error;
        this.emit('changed');
    }

    retry(): void {
        if (this.#child !== null || this.#starting !== null) return;
        const next = this.#idleStatus();
        if (next !== this.#status || this.#error !== null) this.#set(next);
    }

    start(): Promise<boolean> {
        if (this.#gone()) return Promise.resolve(false);
        if (this.#child !== null && this.#status === 'running') return Promise.resolve(true);
        if (this.#starting !== null) return this.#starting;
        this.#starting = this.#launch().finally(() => {
            this.#starting = null;
        });
        return this.#starting;
    }

    async #launch(): Promise<boolean> {
        if (this.#stopping !== null) await this.#stopping;
        const binary = this.#host.browser();
        if (binary === null) {
            this.#set('missing');
            return false;
        }
        this.#set('starting');
        this.#token = await this.#tokenSource();
        if (this.#gone()) return false;
        if (this.#token === null) {
            this.#set('failed', NO_TOKEN);
            return false;
        }
        if (this.#missingScopes(WEB_PLAYER_SCOPES).length > 0) {
            this.#set('failed', NEEDS_RECONNECT);
            return false;
        }
        const url = this.#host.serve(playerPage(this.deviceName), {
            token: () => this.#token,
            onEvent: query => {
                this.#onEvent(parseEvent(query));
            },
        });
        if (url === null) {
            this.#set('failed', SERVE_FAILED);
            return false;
        }
        return new Promise<boolean>(resolve => {
            this.#pending = resolve;
            const child = this.#host.spawn(browserArgs(binary, this.#host.profileDir, url), () => {
                this.#onExit(child);
            });
            if (child === null) {
                this.#host.stopServing();
                this.#set('failed', SPAWN_FAILED);
                this.#settle(false);
                return;
            }
            this.#child = child;
            this.#startTimer.once(START_TIMEOUT_MS, () => {
                this.#fail(START_TIMEOUT);
            });
        });
    }

    #settle(ok: boolean): void {
        const resolve = this.#pending;
        this.#pending = null;
        this.#startTimer.stop();
        resolve?.(ok);
    }

    #onEvent(event: WebPlayerEvent | null): void {
        if (event === null || this.#child === null) return;
        switch (event.kind) {
            case 'ready':
                this.#lastActive = this.#now();
                this.#idleTimer.every(IDLE_CHECK_SECONDS, () => {
                    void this.#tick();
                });
                this.#set('running');
                this.#settle(true);
                return;
            case 'state':
                if (event.playing) this.#lastActive = this.#now();
                return;
            case 'error': {
                const text = ERROR_TEXTS[event.reason];
                if (text !== undefined) this.#fail(event.message === '' ? text : `${text} (${event.message})`);
                return;
            }
            default:
                return;
        }
    }

    #fail(message: string): void {
        this.#set('failed', message);
        this.#settle(false);
        void this.stop();
    }

    #onExit(child: WebPlayerChild | null): void {
        if (child === null || this.#child !== child) return;
        this.#child = null;
        this.#idleTimer.stop();
        this.#host.stopServing();
        this.#settle(false);
        if (this.#destroyed) return;
        const asked = this.#stopped === child;
        this.#stopped = null;
        if (this.#status === 'failed') {
            this.emit('changed');
            return;
        }
        if (asked) this.#set(this.#idleStatus());
        else this.#set('failed', EXITED);
    }

    async #tick(): Promise<void> {
        const child = this.#child;
        if (child === null) return;
        const token = await this.#tokenSource();
        if (child !== this.#child) return;
        if (token !== null) this.#token = token;
        if (idleExpired(this.#lastActive, this.#now(), this.#settings.spotifydIdleMinutes)) void this.stop();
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

    destroy(): void {
        this.#destroyed = true;
        const child = this.#child;
        this.#child = null;
        this.#settle(false);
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
