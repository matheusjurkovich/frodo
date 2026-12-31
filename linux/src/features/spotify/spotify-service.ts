import {Disposables} from '../../shared/disposables.js';
import {Emitter} from '../../shared/emitter.js';
import {Timer} from '../../shared/timer.js';
import type {FrodoSettings} from '../../settings/frodo-settings.js';
import {
    authorizeUrl,
    base64url,
    challengeFromSha256Hex,
    codeExchangeBody,
    isInvalidGrant,
    isValidClientId,
    needsRefresh,
    parseCallback,
    parseQuery,
    missingScopes,
    parseTokenResponse,
    refreshBody,
} from './spotify-auth.js';
import {SCOPES, TOKEN_URL} from './spotify-auth.const.js';
import type {TokenSet} from './spotify-auth.types.js';
import type {HttpMethod, SpotifyBackend} from './spotify-client.types.js';
import {
    canListItems,
    classifyError,
    findLocalDevice,
    isPlayingTarget,
    parseAccount,
    parseDevices,
    parsePlayer,
    parsePlaylistItems,
    parsePlaylists,
    parseSavedTracks,
    parseSearch,
    playBody,
    searchUrl,
    withPatch,
} from './spotify.js';
import {PLAYLIST_ITEMS_LIMIT, PLAYLISTS_LIMIT, SAVED_LIMIT, SPOTIFY_API} from './spotify.const.js';
import {
    DEVICE_POLL_MS,
    DEVICE_WAIT_MS,
    LOGIN_TIMEOUT_MS,
    CONFIRM_MS,
    CONFIRM_POLL_MS,
    PATCH_MS,
    PLAYLIST_PAGES_MAX,
    WATCH_SECONDS,
} from './spotify-service.const.js';
import type {SoloistCommand} from './soloist.types.js';
import type {LocalPlayer, SpotifyServiceDependencies, SpotifyServiceEvents, SpotifyStatus} from './spotify-service.types.js';
import type {
    PlayerPatch,
    PlayerState,
    PlaylistTrack,
    PlayTarget,
    RepeatMode,
    SavedTracks,
    SearchResults,
    SpotifyAccount,
    SpotifyDevice,
    SpotifyError,
    SpotifyPlaylist,
} from './spotify.types.js';
import {parseJson} from '../../shared/json.js';
import {t} from '../../shared/i18n/i18n.js';
import type {Message} from '../../shared/i18n/catalog.types.js';

export class SpotifyApiError extends Error {
    constructor(readonly detail: SpotifyError) {
        super(detail.message);
        this.name = 'SpotifyApiError';
    }
}

class NoDeviceError extends Error {
    constructor(cause: unknown) {
        super('The local player did not show up as a device', {cause});
        this.name = 'NoDeviceError';
    }
}

function messageOf(error: unknown): Message {
    if (error instanceof SpotifyApiError) return () => error.detail.message;
    if (error instanceof NoDeviceError) return () => t.spotify.noDevice;
    return () => (error instanceof Error ? error.message : String(error));
}

export class SpotifyService extends Emitter<SpotifyServiceEvents> {
    readonly #settings: FrodoSettings;
    readonly #backend: SpotifyBackend;
    readonly #localPlayer: LocalPlayer | null;
    readonly #now: () => number;
    readonly #sleep: (ms: number) => Promise<void>;
    readonly #disposables = new Disposables();
    readonly #loginTimer = this.#disposables.own(new Timer());
    readonly #watchTimer = this.#disposables.own(new Timer());
    #status: SpotifyStatus = 'signed-out';
    #error: Message | null = null;
    #notice: Message | null = null;
    #tokens: TokenSet | null = null;
    #refreshing: Promise<TokenSet | null> | null = null;
    #account: SpotifyAccount | null = null;
    #player: PlayerState | null = null;
    #reported: PlayerState | null = null;
    #playerAt = 0;
    #patch: PlayerPatch = {};
    #patchUntil = 0;
    #devices: SpotifyDevice[] = [];
    #verifier = '';
    #state = '';
    #blockedUntil = 0;
    #searchRun = 0;
    #session = 0;
    #watchers = 0;
    #loadingAccount = false;
    readonly #sleeps = new Set<Timer>();

    constructor({settings, backend, localPlayer, now, sleep}: SpotifyServiceDependencies) {
        super();
        this.#settings = settings;
        this.#backend = backend;
        this.#localPlayer = localPlayer ?? null;
        this.#now = now ?? Date.now;
        this.#sleep = sleep ?? (ms => this.#wait(ms));
        this.#disposables.add(() => {
            for (const timer of this.#sleeps) timer.stop();
            this.#sleeps.clear();
        });
        this.#disposables.add(
            settings.onChanged('spotify-client-id', () => {
                void this.#clientChanged();
            }),
        );
        void this.#restore();
    }

    #wait(ms: number): Promise<void> {
        return new Promise(resolve => {
            const timer = new Timer();
            this.#sleeps.add(timer);
            timer.once(ms, () => {
                this.#sleeps.delete(timer);
                resolve();
            });
        });
    }

    get status(): SpotifyStatus {
        return this.#status;
    }

    get error(): string | null {
        return this.#error?.() ?? null;
    }

    get notice(): string | null {
        return this.#notice?.() ?? null;
    }

    get account(): SpotifyAccount | null {
        return this.#account;
    }

    get player(): PlayerState | null {
        return this.#player;
    }

    get devices(): readonly SpotifyDevice[] {
        return this.#devices;
    }

    #set(status: SpotifyStatus, error: Message | null = null): void {
        this.#status = status;
        this.#error = error;
        this.#syncWatch();
        this.emit('changed');
    }

    #baseStatus(): SpotifyStatus {
        return isValidClientId(this.#settings.spotifyClientId) ? 'signed-out' : 'no-client-id';
    }

    #forget(): void {
        this.#session++;
        this.#tokens = null;
        this.#account = null;
        this.#player = null;
        this.#patch = {};
        this.#patchUntil = 0;
        this.#devices = [];
        this.#loginTimer.stop();
        this.#backend.stopListening();
    }

    async #restore(): Promise<void> {
        const session = this.#session;
        if (!isValidClientId(this.#settings.spotifyClientId)) {
            this.#set('no-client-id');
            return;
        }
        const refresh = await this.#backend.lookupRefresh();
        if (this.#stale(session)) return;
        if (refresh === null) {
            this.#set('signed-out');
            return;
        }
        this.#tokens = {accessToken: '', refreshToken: refresh, expiresAt: 0, scopes: null};
        this.#set('ready');
    }

    async #clientChanged(): Promise<void> {
        this.#forget();
        this.#set(this.#baseStatus());
        await this.#backend.clearRefresh().catch(() => undefined);
    }

    #stale(session: number): boolean {
        return session !== this.#session;
    }

    connect(): void {
        const clientId = this.#settings.spotifyClientId;
        if (!isValidClientId(clientId)) {
            this.#set('no-client-id');
            return;
        }
        this.#forget();
        const session = this.#session;
        this.#verifier = base64url(this.#backend.randomBytes(64));
        this.#state = base64url(this.#backend.randomBytes(16));
        const listening = this.#backend.listen(query => {
            void this.#onCallback(session, query);
        });
        if (!listening) {
            this.#set(this.#baseStatus(), () => t.spotify.portBusy);
            return;
        }
        this.#loginTimer.once(LOGIN_TIMEOUT_MS, () => {
            this.cancelConnect();
        });
        this.#set('connecting');
        this.reopenLogin();
    }

    reopenLogin(): void {
        if (this.#status !== 'connecting') return;
        const challenge = challengeFromSha256Hex(this.#backend.sha256Hex(this.#verifier));
        this.#backend.openUri(authorizeUrl({clientId: this.#settings.spotifyClientId, challenge, state: this.#state}));
    }

    cancelConnect(): void {
        if (this.#status !== 'connecting') return;
        this.#forget();
        this.#set(this.#baseStatus());
    }

    async #onCallback(session: number, query: string | null): Promise<void> {
        if (session !== this.#session || this.#status !== 'connecting') return;
        const result = parseCallback(parseQuery(query), this.#state);
        if (result.kind === 'invalid') return;
        this.#backend.stopListening();
        this.#loginTimer.stop();
        if (result.kind === 'denied') {
            this.#set(this.#baseStatus());
            return;
        }
        const response = await this.#backend.postForm(
            TOKEN_URL,
            codeExchangeBody(this.#settings.spotifyClientId, result.code, this.#verifier),
        );
        if (this.#stale(session)) return;
        const tokens = response.status === 200 ? parseTokenResponse(parseJson(response.body), this.#now()) : null;
        if (tokens === null) {
            this.#set(this.#baseStatus(), () => t.spotify.loginFailed);
            return;
        }
        this.#tokens = tokens;
        if (tokens.refreshToken !== null) await this.#backend.storeRefresh(tokens.refreshToken).catch(() => undefined);
        if (this.#stale(session)) return;
        await this.#loadAccount();
    }

    async disconnect(): Promise<void> {
        this.#forget();
        await this.#backend.clearRefresh();
        this.#set(this.#baseStatus());
    }

    async #refresh(refreshToken: string): Promise<TokenSet | null> {
        const session = this.#session;
        const response = await this.#backend.postForm(TOKEN_URL, refreshBody(this.#settings.spotifyClientId, refreshToken));
        if (this.#stale(session)) return null;
        const json = parseJson(response.body);
        const tokens = response.status === 200 ? parseTokenResponse(json, this.#now()) : null;
        if (tokens === null) {
            if (response.status === 0 || response.status >= 500) {
                const failure = classifyError(response.status, '', null);
                this.#set('error', () => failure.message);
                return null;
            }
            if (isInvalidGrant(json) || response.status === 400 || response.status === 401) await this.#backend.clearRefresh();
            this.#tokens = null;
            this.#set(this.#baseStatus());
            return null;
        }
        if (tokens.refreshToken !== null && tokens.refreshToken !== refreshToken) {
            await this.#backend.storeRefresh(tokens.refreshToken).catch(() => undefined);
        }
        this.#tokens = {...tokens, refreshToken: tokens.refreshToken ?? refreshToken};
        return this.#tokens;
    }

    #renew(): Promise<TokenSet | null> {
        const refresh = this.#tokens?.refreshToken;
        if (!refresh) return Promise.resolve(null);
        this.#refreshing ??= this.#refresh(refresh).finally(() => {
            this.#refreshing = null;
        });
        return this.#refreshing;
    }

    missingScopes(required: readonly string[] = SCOPES): string[] {
        return missingScopes(this.#tokens?.scopes ?? null, required);
    }

    async #accessToken(): Promise<string | null> {
        if (this.#tokens === null) return null;
        if (needsRefresh(this.#tokens.expiresAt, this.#now())) return (await this.#renew())?.accessToken ?? null;
        return this.#tokens.accessToken;
    }

    async #api(method: HttpMethod, url: string, body: string | null = null): Promise<unknown> {
        if (this.#now() < this.#blockedUntil) {
            throw new SpotifyApiError(classifyError(429, '', String(Math.ceil((this.#blockedUntil - this.#now()) / 1000))));
        }
        const full = url.startsWith('https://') ? url : `${SPOTIFY_API}${url}`;
        let token = await this.#accessToken();
        if (token === null) throw new SpotifyApiError(classifyError(401, '', null));
        let response = await this.#backend.request(method, full, token, body);
        if (response.status === 401) {
            token = (await this.#renew())?.accessToken ?? null;
            if (token === null) throw new SpotifyApiError(classifyError(401, '', null));
            response = await this.#backend.request(method, full, token, body);
        }
        if (response.status >= 200 && response.status < 300) return response.body === '' ? null : parseJson(response.body);
        const error = classifyError(response.status, response.body, response.retryAfter);
        if (error.retryAfterSeconds !== null) this.#blockedUntil = this.#now() + error.retryAfterSeconds * 1000;
        if (error.kind === 'unauthorized') {
            this.#tokens = null;
            this.#set(this.#baseStatus());
        }
        throw new SpotifyApiError(error);
    }

    async #loadAccount(): Promise<void> {
        const session = this.#session;
        try {
            const account = parseAccount(await this.#api('GET', '/me'));
            if (this.#stale(session)) return;
            this.#account = account;
            this.#set('ready');
        } catch (error) {
            if (error instanceof SpotifyApiError && this.#status !== 'signed-out' && this.#status !== 'no-client-id') {
                this.#set('error', messageOf(error));
            }
        }
    }

    async search(query: string, offset = 0): Promise<SearchResults | null> {
        const run = ++this.#searchRun;
        const json = await this.#api('GET', searchUrl(query, offset));
        return run === this.#searchRun ? parseSearch(json) : null;
    }

    cancelSearch(): void {
        this.#searchRun++;
    }

    async playlists(): Promise<SpotifyPlaylist[]> {
        const all: SpotifyPlaylist[] = [];
        let url: string | null = `/me/playlists?limit=${PLAYLISTS_LIMIT}`;
        for (let page = 0; url !== null && page < PLAYLIST_PAGES_MAX; page++) {
            const parsed = parsePlaylists(await this.#api('GET', url));
            all.push(...parsed.items);
            url = parsed.next;
        }
        return all;
    }

    async savedTracks(): Promise<SavedTracks> {
        return parseSavedTracks(await this.#api('GET', `/me/tracks?limit=${String(SAVED_LIMIT)}`));
    }

    canListItems(playlist: SpotifyPlaylist): boolean {
        return canListItems(playlist, this.#account?.id ?? '');
    }

    async playlistItems(playlist: SpotifyPlaylist): Promise<PlaylistTrack[]> {
        if (!this.canListItems(playlist)) return [];
        return parsePlaylistItems(
            await this.#api('GET', `/playlists/${encodeURIComponent(playlist.id)}/items?limit=${PLAYLIST_ITEMS_LIMIT}`),
        );
    }

    async refreshPlayer(): Promise<void> {
        const session = this.#session;
        try {
            const [player, devices] = await Promise.all([this.#api('GET', '/me/player'), this.#api('GET', '/me/player/devices')]);
            if (this.#stale(session)) return;
            this.#reported = parsePlayer(player);
            this.#player = this.#patched(this.#reported);
            this.#playerAt = this.#now();
            this.#devices = parseDevices(devices);
            this.emit('changed');
        } catch {
            return;
        }
    }

    #patched(player: PlayerState | null): PlayerState | null {
        if (this.#now() >= this.#patchUntil) this.#patch = {};
        return withPatch(player, this.#patch, 0);
    }

    #optimistic(patch: PlayerPatch): void {
        if (Object.keys(patch).length === 0) return;
        const now = this.#now();
        this.#patch = {...this.#patch, ...patch};
        this.#patchUntil = now + PATCH_MS;
        this.#player = withPatch(this.#player, patch, now - this.#playerAt);
        this.#playerAt = now;
        this.emit('changed');
    }

    async #until(done: (player: PlayerState | null) => boolean): Promise<void> {
        const session = this.#session;
        for (let waited = 0; waited < CONFIRM_MS; waited += CONFIRM_POLL_MS) {
            await this.refreshPlayer();
            if (this.#stale(session) || done(this.#reported)) return;
            await this.#sleep(CONFIRM_POLL_MS);
        }
    }

    #dropPatch(): void {
        this.#patch = {};
        this.#patchUntil = 0;
        void this.refreshPlayer();
    }

    ensureAccount(): void {
        if (this.#account !== null || this.#tokens === null || this.#loadingAccount) return;
        if (this.#status !== 'ready' && this.#status !== 'error') return;
        this.#loadingAccount = true;
        void this.#loadAccount().finally(() => {
            this.#loadingAccount = false;
        });
    }

    watch(): () => void {
        this.#watchers++;
        if (this.#watchers === 1) this.ensureAccount();
        this.#syncWatch();
        let released = false;
        return () => {
            if (released) return;
            released = true;
            this.#watchers--;
            this.#syncWatch();
        };
    }

    #syncWatch(): void {
        const on = this.#watchers > 0 && this.#status === 'ready';
        if (on === this.#watchTimer.active) return;
        if (!on) {
            this.#watchTimer.stop();
            return;
        }
        void this.refreshPlayer();
        this.#watchTimer.every(WATCH_SECONDS, () => {
            void this.refreshPlayer();
        });
    }

    #localNamesNow(): string[] {
        return this.#localPlayer === null ? [] : [this.#localPlayer.deviceName];
    }

    async #startLocal(): Promise<boolean> {
        const player = this.#localPlayer;
        return player !== null && player.ready && (await player.start());
    }

    async #waitForDevice(): Promise<SpotifyDevice | null> {
        const session = this.#session;
        for (let waited = 0; waited <= DEVICE_WAIT_MS; waited += DEVICE_POLL_MS) {
            try {
                this.#devices = parseDevices(await this.#api('GET', '/me/player/devices'));
            } catch {
                this.#devices = [];
            }
            const local = findLocalDevice(this.#devices, this.#localNamesNow());
            if (local !== null) return local;
            await this.#sleep(DEVICE_POLL_MS);
            if (this.#stale(session)) return null;
        }
        return null;
    }

    async #withNotice<T>(action: () => Promise<T>): Promise<T | null> {
        try {
            const result = await action();
            this.dismissNotice();
            return result;
        } catch (error) {
            this.#notice = messageOf(error);
            this.emit('changed');
            return null;
        }
    }

    dismissNotice(): void {
        if (this.#notice === null) return;
        this.#notice = null;
        this.emit('changed');
    }

    #query(deviceId: string | null): string {
        return deviceId ? `?device_id=${encodeURIComponent(deviceId)}` : '';
    }

    #canStartFor(error: unknown): boolean {
        if (!(error instanceof SpotifyApiError)) return false;
        if (error.detail.kind === 'no-device') return true;
        return error.detail.kind === 'other' && !this.#devices.some(device => device.active);
    }

    async #openLocal(): Promise<SpotifyDevice | null> {
        try {
            return findLocalDevice(parseDevices(await this.#api('GET', '/me/player/devices')), this.#localNamesNow());
        } catch {
            return null;
        }
    }

    async #startAndWait(cause?: unknown): Promise<SpotifyDevice> {
        const open = await this.#openLocal();
        if (open !== null) return open;
        const device = (await this.#startLocal()) ? await this.#waitForDevice() : null;
        if (device === null) throw new NoDeviceError(cause);
        return device;
    }

    play(target: PlayTarget, deviceId: string | null = null): Promise<boolean | null> {
        this.#optimistic({playing: true});
        return this.#withNotice(async () => {
            try {
                await this.#api('PUT', `/me/player/play${this.#query(deviceId)}`, playBody(target));
            } catch (error) {
                if (!this.#canStartFor(error)) throw error;
                const device = await this.#startAndWait(error);
                await this.#api('PUT', `/me/player/play${this.#query(device.id)}`, playBody(target));
            }
            await this.#until(player => isPlayingTarget(player, target));
            return true;
        }).then(result => {
            if (result === null) this.#dropPatch();
            return result;
        });
    }

    #controlLocal(command: SoloistCommand): boolean {
        const local = this.#localPlayer;
        if (local === null || this.#player?.device?.name !== local.deviceName) return false;
        return local.control(command);
    }

    #command(
        local: SoloistCommand,
        method: HttpMethod,
        path: string,
        patch: PlayerPatch = {},
        done: (player: PlayerState | null) => boolean = () => true,
        holdUntilConfirmed = false,
    ): Promise<boolean | null> {
        this.#optimistic(patch);
        if (holdUntilConfirmed) this.#patchUntil = this.#now() + CONFIRM_MS;
        return this.#withNotice(async () => {
            try {
                if (!this.#controlLocal(local)) await this.#api(method, path);
            } catch (error) {
                this.#dropPatch();
                throw error;
            }
            await this.#until(done);
            if (holdUntilConfirmed) this.#patchUntil = Math.min(this.#patchUntil, this.#now() + PATCH_MS);
            return true;
        });
    }

    pause(): Promise<boolean | null> {
        return this.#command({kind: 'pause'}, 'PUT', '/me/player/pause', {playing: false}, player => player?.playing === false, true);
    }

    resume(): Promise<boolean | null> {
        return this.#command({kind: 'resume'}, 'PUT', '/me/player/play', {playing: true}, player => player?.playing === true, true);
    }

    #trackChanged(): (player: PlayerState | null) => boolean {
        const before = this.#player?.item?.uri ?? null;
        return player => (player?.item?.uri ?? null) !== before;
    }

    next(): Promise<boolean | null> {
        return this.#command({kind: 'next'}, 'POST', '/me/player/next', {}, this.#trackChanged());
    }

    previous(): Promise<boolean | null> {
        return this.#command({kind: 'previous'}, 'POST', '/me/player/previous', {}, this.#trackChanged());
    }

    setShuffle(on: boolean): Promise<boolean | null> {
        return this.#command({kind: 'shuffle', on}, 'PUT', `/me/player/shuffle?state=${String(on)}`, {shuffle: on});
    }

    setRepeat(mode: RepeatMode): Promise<boolean | null> {
        return this.#command({kind: 'repeat', mode}, 'PUT', `/me/player/repeat?state=${mode}`, {repeat: mode});
    }

    setVolume(percent: number): Promise<boolean | null> {
        const volume = Math.round(Math.min(100, Math.max(0, percent)));
        return this.#command({kind: 'volume', volume}, 'PUT', `/me/player/volume?volume_percent=${String(volume)}`, {volume});
    }

    transfer(deviceId: string): Promise<boolean | null> {
        return this.#withNotice(async () => {
            const known = this.#devices.some(device => device.id === deviceId);
            const device = known ? deviceId : (await this.#startAndWait()).id;
            await this.#api('PUT', '/me/player', JSON.stringify({device_ids: [device], play: true}));
            await this.refreshPlayer();
            return true;
        });
    }

    async playLocal(): Promise<boolean | null> {
        return this.#withNotice(async () => {
            const device = await this.#startAndWait();
            await this.#api('PUT', '/me/player', JSON.stringify({device_ids: [device.id], play: true}));
            await this.refreshPlayer();
            return true;
        });
    }

    destroy(): void {
        this.#forget();
        this.#disposables.dispose();
        this.#backend.destroy();
        this.clearListeners();
    }
}
