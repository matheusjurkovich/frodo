import Gio from 'gi://Gio';
import Soup from 'gi://Soup?version=3.0';
import {isActiveProfile} from './claude-profiles.js';
import type {ClaudeProfile} from '../../settings/claude-profile.types.js';
import {accountSummary, claudeErrorMessage, claudeMeters, normalizeSpend, normalizeWindows, tierLabel} from './claude-usage.js';
import type {Meter, MeterSource} from '../../shared/meter.types.js';
import {Disposables} from '../../shared/disposables.js';
import {Emitter} from '../../shared/emitter.js';
import {Timer} from '../../shared/timer.js';
import {ClaudeApiError, ClaudeClient, ExpiredTokenError, SignedOutError, defaultConfigDir, soupTransport} from './claude-client.js';
import type {Transport} from './claude-client.types.js';
import {ensureProfiles} from './claude-profiles-service.js';
import type {FrodoSettings} from '../../settings/frodo-settings.js';
import {TIMEOUT_SECONDS, MIN_REFRESH_MS} from './claude-service.const.js';
import type {Entry, ProfileUsage, StoredUsage} from './claude-service.types.js';
import {t} from '../../shared/i18n/i18n.js';

function initialUsage(profile: ClaudeProfile, active: boolean): StoredUsage {
    return {profile, active, status: 'loading', windows: [], spend: null, tier: null, subtitle: null, error: null, updatedAt: 0};
}

function errorStatus(error: unknown): {status: number | null; apiMessage: string | null} {
    return error instanceof ClaudeApiError ? {status: error.status, apiMessage: error.apiMessage} : {status: null, apiMessage: null};
}

export class ClaudeService extends Emitter<{changed: []}> implements MeterSource {
    readonly #settings: FrodoSettings;
    readonly #session = new Soup.Session({timeout: TIMEOUT_SECONDS});
    readonly #cancellable = new Gio.Cancellable();
    readonly #disposables = new Disposables();
    readonly #timer = this.#disposables.own(new Timer());
    readonly #transport: Transport;
    #entries: Entry[] = [];
    #running: {entries: Entry[]; promise: Promise<void>} | null = null;
    #lastRefresh = 0;
    #lastFailed = false;

    constructor(settings: FrodoSettings, transport?: Transport) {
        super();
        this.#settings = settings;
        this.#transport = transport ?? soupTransport(this.#session, this.#cancellable);
        this.#disposables.add(
            settings.onChanged('claude-poll-minutes', () => {
                this.#schedule();
            }),
        );
        this.#disposables.add(
            settings.onChanged('claude-profiles', () => {
                this.#rebuild(settings.claudeProfiles);
            }),
        );
        void ensureProfiles(settings).then(profiles => {
            if (!this.#cancellable.is_cancelled() && this.#entries.length === 0) this.#rebuild(profiles);
        });
        this.#schedule();
    }

    get profiles(): readonly ProfileUsage[] {
        return this.#entries.map(({usage}) => ({...usage, subtitle: usage.subtitle?.() ?? null, error: usage.error?.() ?? null}));
    }

    get active(): ProfileUsage | null {
        return this.profiles.find(usage => usage.active) ?? this.profiles[0] ?? null;
    }

    meters(now: number): Meter[] {
        return claudeMeters(this.active?.windows ?? [], now);
    }

    get lastRefresh(): number {
        return this.#lastRefresh;
    }

    get lastFailed(): boolean {
        return this.#lastFailed;
    }

    refreshIfStale(maxAgeSeconds: number): void {
        if (Date.now() - this.#lastRefresh >= maxAgeSeconds * 1000) void this.refresh(true);
    }

    refresh(force = false): Promise<void> {
        const entries = this.#entries;
        if (this.#running?.entries === entries) return this.#running.promise;
        if (!force && Date.now() - this.#lastRefresh < MIN_REFRESH_MS) return Promise.resolve();
        this.#lastRefresh = Date.now();
        const promise = this.#refreshAll(entries).finally(() => {
            if (this.#running?.promise === promise) this.#running = null;
        });
        this.#running = {entries, promise};
        return promise;
    }

    async #refreshAll(entries: Entry[]): Promise<void> {
        await Promise.all(entries.map(entry => this.#refreshEntry(entry)));
        if (entries !== this.#entries) return;
        this.#lastFailed = entries.length > 0 && entries.every(entry => entry.usage.status === 'error');
        this.emit('changed');
    }

    #rebuild(profiles: readonly ClaudeProfile[]): void {
        const defaultDir = defaultConfigDir();
        const hasActive = profiles.some(profile => isActiveProfile(profile, defaultDir));
        this.#entries = profiles.map((profile, index) => {
            const active = hasActive ? isActiveProfile(profile, defaultDir) : index === 0;
            return {client: new ClaudeClient(profile.configDir, this.#transport), usage: initialUsage(profile, active)};
        });
        this.emit('changed');
        void this.refresh(true);
    }

    #schedule(): void {
        this.#timer.every(Math.max(1, this.#settings.claudePollMinutes) * 60, () => {
            void this.refresh();
        });
    }

    #update(entry: Entry, changes: Partial<StoredUsage>): void {
        entry.usage = {...entry.usage, ...changes};
        this.emit('changed');
    }

    async #refreshEntry(entry: Entry): Promise<void> {
        const credentials = await entry.client.credentials();
        if (credentials?.subscriptionType || credentials?.rateLimitTier)
            this.#update(entry, {tier: tierLabel(credentials.subscriptionType, credentials.rateLimitTier)});

        const [usage, profile] = await Promise.allSettled([entry.client.fetchUsage(credentials), entry.client.fetchProfile(credentials)]);

        if (usage.status === 'rejected') {
            this.#applyError(entry, usage.reason);
            return;
        }
        const account = profile.status === 'fulfilled' ? accountSummary(profile.value) : null;
        this.#update(entry, {
            status: 'ok',
            windows: normalizeWindows(usage.value),
            spend: normalizeSpend(usage.value),
            error: null,
            updatedAt: Date.now(),
            ...(account ? {subtitle: () => account.subtitle, tier: tierLabel(account.plan, account.rateLimitTier)} : {}),
        });
    }

    #applyError(entry: Entry, error: unknown): void {
        if (error instanceof SignedOutError) {
            this.#update(entry, {status: 'signed-out', windows: [], spend: null, error: () => t.ai.errors.signedOut});
            return;
        }
        if (error instanceof ExpiredTokenError) {
            const hasData = entry.usage.windows.length > 0 || entry.usage.spend !== null;
            this.#update(entry, {status: hasData ? 'ok' : 'error', error: () => t.ai.errors.stale});
            return;
        }
        const {status, apiMessage} = errorStatus(error);
        if (status === 429 && entry.usage.status === 'ok') return;
        this.#update(entry, {status: 'error', error: () => claudeErrorMessage(status, apiMessage)});
    }

    destroy(): void {
        this.#cancellable.cancel();
        this.#disposables.dispose();
        this.#session.abort();
        this.clearListeners();
    }
}
