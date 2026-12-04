import {Disposables} from '../../shared/disposables.js';
import {Emitter} from '../../shared/emitter.js';
import {Timer} from '../../shared/timer.js';
import type {LibrespotService} from './librespot-service.js';
import type {HttpMethod, SpotifyBackend} from './spotify-client.types.js';
import {
    AFTER_COMMAND_MS,
    API_POLL_MS,
    API_WAIT_MS,
    CONTEXT_POLL_MS,
    CONTEXT_WAIT_MS,
    NO_DEVICE,
    PLAYER_OFF,
    PLAYLIST_PAGES_MAX,
    WATCH_SECONDS,
} from './spotify-service.const.js';
import type {SpotifyServiceDependencies, SpotifyServiceEvents, SpotifyStatus} from './spotify-service.types.js';
import {
    commandBody,
    errorMessage,
    parseCluster,
    parseContextTracks,
    parseLibraryPlaylists,
    parseSearchPage,
    parseUsername,
    remoteUri,
    searchPath,
    targetDevice,
    volumeFromPercent,
} from './spotify.js';
import {PLAYLISTS_LIMIT, SAVED_URI, SEARCH_KINDS} from './spotify.const.js';
import type {
    PlayerState,
    PlaylistTrack,
    PlayTarget,
    RemoteEndpoint,
    SavedTracks,
    SearchResults,
    SpotifyAccount,
    SpotifyDevice,
    SpotifyPlaylist,
} from './spotify.types.js';

export class SpotifyService extends Emitter<SpotifyServiceEvents> {
    readonly #player: LibrespotService;
    readonly #backend: SpotifyBackend;
    readonly #sleep: (ms: number) => Promise<void>;
    readonly #disposables = new Disposables();
    readonly #watchTimer = this.#disposables.own(new Timer());
    readonly #sleeps = new Set<Timer>();
    #notice: string | null = null;
    #account: SpotifyAccount | null = null;
    #state: PlayerState | null = null;
    #devices: SpotifyDevice[] = [];
    #searchRun = 0;
    #watching = false;
    #destroyed = false;

    constructor({player, backend, sleep}: SpotifyServiceDependencies) {
        super();
        this.#player = player;
        this.#backend = backend;
        this.#sleep = sleep ?? (ms => this.#wait(ms));
        this.#disposables.add(() => {
            for (const timer of this.#sleeps) timer.stop();
            this.#sleeps.clear();
        });
        this.#disposables.add(
            player.on('changed', () => {
                if (this.status !== 'ready') {
                    this.#account = null;
                    this.#state = null;
                    this.#devices = [];
                }
                this.#syncWatch();
                this.emit('changed');
            }),
        );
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
        switch (this.#player.status) {
            case 'missing':
            case 'installing':
            case 'unsupported':
                return 'no-player';
            case 'signed-out':
                return 'signed-out';
            case 'authenticating':
                return 'connecting';
            case 'crashed':
            case 'failed':
                return 'error';
            default:
                return 'ready';
        }
    }

    get error(): string | null {
        return this.#player.error;
    }

    get notice(): string | null {
        return this.#notice;
    }

    get account(): SpotifyAccount | null {
        return this.#account;
    }

    get player(): PlayerState | null {
        return this.#state;
    }

    get devices(): readonly SpotifyDevice[] {
        return this.#devices;
    }

    connect(): void {
        void this.#player.start();
    }

    reopenLogin(): void {
        this.#player.reopenLogin();
    }

    cancelConnect(): void {
        void this.#player.stop();
    }

    async #call(method: HttpMethod, path: string, body?: string): Promise<unknown> {
        if (!(await this.#player.start())) throw new Error(PLAYER_OFF);
        let response = await this.#backend.request(method, path, body);
        for (let waited = 0; (response.status === 0 || response.status === 204) && waited < API_WAIT_MS; waited += API_POLL_MS) {
            await this.#sleep(API_POLL_MS);
            if (this.#destroyed) throw new Error(PLAYER_OFF);
            response = await this.#backend.request(method, path, body);
        }
        if (response.status < 200 || response.status >= 300 || response.status === 204)
            throw new Error(errorMessage(response.status, path));
        if (response.body === '') return null;
        try {
            return JSON.parse(response.body) as unknown;
        } catch {
            return null;
        }
    }

    async search(query: string, offset = 0): Promise<SearchResults | null> {
        const run = ++this.#searchRun;
        const [track, artist, album, playlist] = await Promise.all(
            SEARCH_KINDS.map(async kind => parseSearchPage(kind, await this.#call('GET', searchPath(kind, query, offset)))),
        );
        if (run !== this.#searchRun || track === undefined || artist === undefined || album === undefined || playlist === undefined)
            return null;
        return {
            track: track.items,
            artist: artist.items,
            album: album.items,
            playlist: playlist.items,
            total: {track: track.total, artist: artist.total, album: album.total, playlist: playlist.total},
        };
    }

    cancelSearch(): void {
        this.#searchRun++;
    }

    async playlists(): Promise<SpotifyPlaylist[]> {
        const all: SpotifyPlaylist[] = [];
        for (let page = 0; page < PLAYLIST_PAGES_MAX; page++) {
            const result = parseLibraryPlaylists(
                await this.#call('GET', `/library/playlists?offset=${String(all.length)}&limit=${String(PLAYLISTS_LIMIT)}`),
            );
            all.push(...result.items);
            if (result.items.length === 0 || all.length >= result.total) break;
        }
        return all;
    }

    async #contextTracks(uri: string): Promise<SavedTracks> {
        const path = `/context/tracks?uri=${encodeURIComponent(uri)}`;
        let listing = parseContextTracks(await this.#call('GET', path));
        for (let waited = 0; (!listing.ready || listing.cached < listing.length) && waited < CONTEXT_WAIT_MS; waited += CONTEXT_POLL_MS) {
            await this.#sleep(CONTEXT_POLL_MS);
            if (this.#destroyed) break;
            listing = parseContextTracks(await this.#call('GET', path));
        }
        return {tracks: listing.tracks, total: listing.length};
    }

    savedTracks(): Promise<SavedTracks> {
        return this.#contextTracks(SAVED_URI);
    }

    async playlistItems(playlist: SpotifyPlaylist): Promise<PlaylistTrack[]> {
        return (await this.#contextTracks(playlist.uri)).tracks;
    }

    async refreshPlayer(): Promise<void> {
        if (this.status !== 'ready') return;
        try {
            const cluster = parseCluster(await this.#call('GET', '/connect/devices'));
            if (this.#destroyed) return;
            this.#devices = [...cluster.devices];
            this.#state = cluster.player;
        } catch {
            this.#devices = [];
            this.#state = null;
        }
        if (!this.#destroyed) this.emit('changed');
    }

    async #loadAccount(): Promise<void> {
        if (this.#account !== null) return;
        try {
            const name = parseUsername(await this.#call('GET', '/status'));
            if (name === null || this.#destroyed) return;
            this.#account = {id: name, name};
            this.emit('changed');
        } catch {
            return;
        }
    }

    ensureAccount(): void {
        if (this.status === 'ready') void this.#loadAccount();
    }

    setWatching(watching: boolean): void {
        if (watching === this.#watching) return;
        this.#watching = watching;
        this.#player.hold(watching);
        this.#syncWatch();
    }

    #syncWatch(): void {
        const on = this.#watching && this.status === 'ready';
        if (on === this.#watchTimer.active) return;
        if (!on) {
            this.#watchTimer.stop();
            return;
        }
        this.ensureAccount();
        void this.refreshPlayer();
        this.#watchTimer.every(WATCH_SECONDS, () => {
            void this.refreshPlayer();
        });
    }

    async #withNotice(action: () => Promise<void>): Promise<boolean> {
        try {
            await action();
            this.#notice = null;
            await this.#sleep(AFTER_COMMAND_MS);
            await this.refreshPlayer();
            return true;
        } catch (error) {
            this.#notice = error instanceof Error ? error.message : String(error);
            this.emit('changed');
            return false;
        }
    }

    async #command(endpoint: RemoteEndpoint, extra: Record<string, string | number> = {}, device?: SpotifyDevice): Promise<void> {
        const target = device ?? this.#devices.find(item => item.active);
        if (target === undefined) throw new Error(NO_DEVICE);
        await this.#call('POST', '/connect/command', commandBody(target.id, endpoint, extra));
    }

    play(target: PlayTarget): Promise<boolean> {
        return this.#withNotice(async () => {
            await this.refreshPlayer();
            const device = targetDevice(this.#devices);
            if (device === null) throw new Error(NO_DEVICE);
            const extra: Record<string, string> = {uri: remoteUri(target.uri, this.#account?.id ?? null)};
            if (target.skipTo !== undefined) extra.skip_to_uri = target.skipTo;
            await this.#command('play', extra, device);
        });
    }

    pause(): Promise<boolean> {
        return this.#withNotice(() => this.#command('pause'));
    }

    resume(): Promise<boolean> {
        return this.#withNotice(() => this.#command('resume'));
    }

    next(): Promise<boolean> {
        return this.#withNotice(() => this.#command('skip_next'));
    }

    previous(): Promise<boolean> {
        return this.#withNotice(() => this.#command('skip_prev'));
    }

    setVolume(percent: number): Promise<boolean> {
        return this.#withNotice(() => this.#command('set_volume', {volume: volumeFromPercent(percent)}));
    }

    transfer(deviceId: string): Promise<boolean> {
        return this.#withNotice(async () => {
            await this.#call('POST', '/connect/transfer', JSON.stringify({device_id: deviceId}));
        });
    }

    destroy(): void {
        this.#destroyed = true;
        this.#disposables.dispose();
        this.#backend.destroy();
        this.clearListeners();
    }
}
