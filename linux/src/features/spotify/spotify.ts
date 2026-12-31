import {formatNumber} from '../../shared/format.js';
import {count, isRecord, parseJson, text} from '../../shared/json.js';
import {
    DEFAULT_RETRY_SECONDS,
    IMAGE_MIN_WIDTH,
    MPRIS_TRACK_PATH,
    PLAYLIST_ITEMS_LIMIT,
    SAVED_LIMIT,
    SEARCH_KINDS,
    SEARCH_LIMIT,
    SPOTIFY_API,
} from './spotify.const.js';
import type {
    MprisMetadata,
    MprisStatus,
    PlayerPatch,
    PlayerState,
    PlaylistPage,
    PlaylistTrack,
    PlayTarget,
    SavedTracks,
    RepeatMode,
    SearchResults,
    SpotifyAccount,
    SpotifyDevice,
    SpotifyError,
    SpotifyErrorKind,
    SpotifyImage,
    SpotifyItem,
    SpotifyKind,
    SpotifyPlaylist,
} from './spotify.types.js';
import {language, t} from '../../shared/i18n/i18n.js';
import {LOCALES} from '../../shared/i18n/language.const.js';

function field(value: unknown, ...path: string[]): unknown {
    let current = value;
    for (const key of path) current = isRecord(current) ? current[key] : undefined;
    return current;
}

function list(value: unknown): unknown[] {
    return Array.isArray(value) ? value : [];
}

function names(value: unknown): string {
    return list(value)
        .map(item => text(field(item, 'name')))
        .filter((name): name is string => name !== null)
        .join(', ');
}

function duration(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

export function pickImage(images: unknown, minWidth = IMAGE_MIN_WIDTH): string | null {
    const all: SpotifyImage[] = list(images)
        .map(image => ({url: text(field(image, 'url')), width: count(field(image, 'width'))}))
        .filter((image): image is SpotifyImage => image.url !== null);
    if (all.length === 0) return null;
    const wide = all.filter(image => image.width >= minWidth).sort((a, b) => a.width - b.width);
    if (wide.length > 0) return wide[0]?.url ?? null;
    return [...all].sort((a, b) => b.width - a.width)[0]?.url ?? null;
}

function base(value: unknown): {id: string; uri: string; name: string | null} | null {
    const id = text(field(value, 'id'));
    const uri = text(field(value, 'uri'));
    if (id === null || uri === null) return null;
    return {id, uri, name: text(field(value, 'name'))};
}

function named(value: unknown): {id: string; uri: string; title: string} | null {
    const head = base(value);
    return head && {id: head.id, uri: head.uri, title: head.name ?? t.spotify.untitled};
}

export function parseTrack(value: unknown): SpotifyItem | null {
    const head = base(value);
    if (head === null) return null;
    const artist = names(field(value, 'artists'));
    const album = text(field(value, 'album', 'name'));
    const {name, ...ids} = head;
    return {
        ...ids,
        get title() {
            return name ?? t.spotify.untitledTrack;
        },
        kind: 'track',
        subtitle: [artist, album].filter(Boolean).join(' · '),
        durationMs: duration(field(value, 'duration_ms')),
        imageUrl: pickImage(field(value, 'album', 'images')),
        ...(album ? {album} : {}),
        ...(artist ? {artist} : {}),
    };
}

function parseArtist(value: unknown): SpotifyItem | null {
    const head = named(value);
    if (head === null) return null;
    return {...head, kind: 'artist', subtitle: t.spotify.artist, durationMs: null, imageUrl: pickImage(field(value, 'images'))};
}

function parseAlbum(value: unknown): SpotifyItem | null {
    const head = named(value);
    if (head === null) return null;
    const year = text(field(value, 'release_date'))?.slice(0, 4) ?? null;
    return {
        ...head,
        kind: 'album',
        subtitle: [t.spotify.album, names(field(value, 'artists')), year].filter(Boolean).join(' · '),
        durationMs: null,
        imageUrl: pickImage(field(value, 'images')),
    };
}

function playlistTotal(value: unknown): number {
    return count(field(value, 'items', 'total')) || count(field(value, 'tracks', 'total'));
}

export function parsePlaylist(value: unknown): SpotifyPlaylist | null {
    const head = named(value);
    if (head === null) return null;
    const owner = text(field(value, 'owner', 'display_name')) ?? text(field(value, 'owner', 'id')) ?? '';
    const total = playlistTotal(value);
    return {
        ...head,
        kind: 'playlist',
        subtitle: [trackCount(total), owner && t.spotify.by(owner)].filter(Boolean).join(' · '),
        durationMs: null,
        imageUrl: pickImage(field(value, 'images')),
        ownerId: text(field(value, 'owner', 'id')) ?? '',
        collaborative: field(value, 'collaborative') === true,
        trackCount: total,
    };
}

const parsers: Record<SpotifyKind, (value: unknown) => SpotifyItem | null> = {
    track: parseTrack,
    artist: parseArtist,
    album: parseAlbum,
    playlist: parsePlaylist,
};

function collect(kind: SpotifyKind, json: unknown): SpotifyItem[] {
    return list(field(json, `${kind}s`, 'items'))
        .map(parsers[kind])
        .filter((item): item is SpotifyItem => item !== null);
}

export function searchUrl(query: string, offset = 0): string {
    const params = [
        `q=${encodeURIComponent(query.trim())}`,
        `type=${SEARCH_KINDS.join(',')}`,
        `limit=${SEARCH_LIMIT}`,
        `offset=${Math.max(0, Math.floor(offset))}`,
    ];
    return `${SPOTIFY_API}/search?${params.join('&')}`;
}

export function parseSearch(json: unknown): SearchResults {
    const total = (kind: SpotifyKind): number => count(field(json, `${kind}s`, 'total'));
    return {
        track: collect('track', json),
        artist: collect('artist', json),
        album: collect('album', json),
        playlist: collect('playlist', json),
        total: {track: total('track'), artist: total('artist'), album: total('album'), playlist: total('playlist')},
    };
}

export function parsePlaylists(json: unknown): PlaylistPage {
    return {
        items: list(field(json, 'items'))
            .map(parsePlaylist)
            .filter((item): item is SpotifyPlaylist => item !== null),
        next: text(field(json, 'next')),
    };
}

export function canListItems(playlist: SpotifyPlaylist, userId: string): boolean {
    return playlist.collaborative || (userId !== '' && playlist.ownerId === userId);
}

function playlistTracks(entries: unknown[]): PlaylistTrack[] {
    return entries
        .map(entry => field(entry, 'item') ?? field(entry, 'track'))
        .map(parseTrack)
        .filter((track): track is SpotifyItem => track !== null)
        .map(track => ({
            uri: track.uri,
            title: track.title,
            artist: track.subtitle.split(' · ')[0] ?? '',
            durationMs: track.durationMs,
        }));
}
export function parsePlaylistItems(json: unknown): PlaylistTrack[] {
    return playlistTracks(list(field(json, 'items')));
}

export function parseSavedTracks(json: unknown): SavedTracks {
    return {tracks: playlistTracks(list(field(json, 'items'))), total: count(field(json, 'total'))};
}

export function parseDevice(value: unknown): SpotifyDevice | null {
    const id = text(field(value, 'id'));
    const name = text(field(value, 'name'));
    if (id === null || name === null) return null;
    const volume = field(value, 'volume_percent');
    return {
        id,
        name,
        type: text(field(value, 'type')) ?? 'Unknown',
        active: field(value, 'is_active') === true,
        restricted: field(value, 'is_restricted') === true,
        volume: typeof volume === 'number' ? volume : null,
    };
}

export function parseDevices(json: unknown): SpotifyDevice[] {
    return list(field(json, 'devices'))
        .map(parseDevice)
        .filter((device): device is SpotifyDevice => device !== null);
}

function repeatMode(value: unknown): RepeatMode {
    return value === 'context' || value === 'track' ? value : 'off';
}

export function parsePlayer(json: unknown): PlayerState | null {
    if (!isRecord(json)) return null;
    const progress = field(json, 'progress_ms');
    return {
        device: parseDevice(field(json, 'device')),
        playing: field(json, 'is_playing') === true,
        shuffle: field(json, 'shuffle_state') === true,
        repeat: repeatMode(field(json, 'repeat_state')),
        progressMs: typeof progress === 'number' ? progress : null,
        item: parseTrack(field(json, 'item')),
        contextUri: text(field(json, 'context', 'uri')),
    };
}

export function isPlayingTarget(player: PlayerState | null, target: PlayTarget): boolean {
    if (player === null || !player.playing || player.item === null) return false;
    const track = target.offsetUri ?? (target.kind === 'tracks' ? target.uris[0] : undefined);
    if (track !== undefined && player.item.uri !== track) return false;
    return target.kind === 'tracks' || player.contextUri === target.uri;
}

export function withPatch(player: PlayerState | null, patch: PlayerPatch, elapsedMs: number): PlayerState | null {
    if (player === null) return null;
    const {volume, ...rest} = patch;
    const device = volume === undefined || player.device === null ? player.device : {...player.device, volume};
    const moving = patch.playing !== undefined && player.playing;
    const progressMs = moving && player.progressMs !== null ? player.progressMs + elapsedMs : player.progressMs;
    return {...player, ...rest, device, progressMs};
}

export function parseAccount(json: unknown): SpotifyAccount | null {
    const id = text(field(json, 'id'));
    if (id === null) return null;
    return {id, name: text(field(json, 'display_name')) ?? id};
}

export function playBody(target: PlayTarget): string {
    if (target.kind === 'tracks') {
        return JSON.stringify(target.offsetUri ? {uris: target.uris, offset: {uri: target.offsetUri}} : {uris: target.uris});
    }
    return JSON.stringify(target.offsetUri ? {context_uri: target.uri, offset: {uri: target.offsetUri}} : {context_uri: target.uri});
}

export function playTargetFor(item: SpotifyItem): PlayTarget {
    return item.kind === 'track' ? {kind: 'tracks', uris: [item.uri]} : {kind: 'context', uri: item.uri};
}

function errorKind(status: number, json: unknown): SpotifyErrorKind {
    const reason = text(field(json, 'error', 'reason')) ?? '';
    const message = (text(field(json, 'error', 'message')) ?? '').toLowerCase();
    if (status === 0 || status >= 500) return 'offline';
    if (status === 401) return 'unauthorized';
    if (status === 429) return 'rate-limited';
    if (status === 404 && reason === 'NO_ACTIVE_DEVICE') return 'no-device';
    if (status === 403 && reason === 'PREMIUM_REQUIRED') return 'premium';
    if (status === 403 && message.includes('not registered')) return 'not-allowed';
    return 'other';
}

export function classifyError(status: number, body: string, retryAfter: string | null): SpotifyError {
    const kind = errorKind(status, parseJson(body));
    const seconds = Number.parseInt(retryAfter ?? '', 10);
    return {
        kind,
        get message() {
            return t.spotify.errors[kind];
        },
        retryAfterSeconds: kind === 'rate-limited' ? (Number.isFinite(seconds) && seconds > 0 ? seconds : DEFAULT_RETRY_SECONDS) : null,
    };
}

export function callbackPage(): string {
    return [
        `<!doctype html><html lang="${LOCALES[language()]}"><meta charset="utf-8"><title>Frodo</title>`,
        '<body style="font-family:sans-serif;padding:48px;background:#0a0a0b;color:#f4f4f5">',
        `<h1>${t.spotify.loginDone}</h1><p>${t.spotify.loginDoneHint}</p></body></html>`,
    ].join('');
}

export function formatDuration(ms: number | null): string {
    if (ms === null) return '';
    const total = Math.round(ms / 1000);
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function trackCount(n: number): string {
    return t.spotify.tracks(n, formatNumber(n));
}

export function savedSubtitle(total: number): string {
    const count = trackCount(total);
    return total > SAVED_LIMIT ? t.spotify.latestOnly(count, SAVED_LIMIT) : count;
}

export function playlistNote(total: number, shown: number): string | null {
    if (shown === 0) return total === 0 ? t.spotify.emptyPlaylist : t.spotify.hiddenTracks;
    if (total <= PLAYLIST_ITEMS_LIMIT) return null;
    return t.spotify.firstTracks(PLAYLIST_ITEMS_LIMIT, trackCount(total));
}

export function nameInitials(name: string): string {
    const words = name.trim().split(/\s+/);
    const letters =
        words.length === 1 ? Array.from(name.trim()).slice(0, 2) : [words[0], words.at(-1)].map(word => Array.from(word ?? '')[0]);
    return letters.join('').toUpperCase() || '?';
}

export function findLocalDevice(devices: readonly SpotifyDevice[], names: readonly string[]): SpotifyDevice | null {
    return devices.find(device => names.includes(device.name) && !device.restricted) ?? null;
}

export function mprisStatus(player: PlayerState | null): MprisStatus {
    if (!player?.item) return 'Stopped';
    return player.playing ? 'Playing' : 'Paused';
}

export function mprisMetadata(player: PlayerState | null): MprisMetadata | null {
    const item = player?.item;
    if (!item) return null;
    return {
        trackId: `${MPRIS_TRACK_PATH}/${item.id.replace(/[^A-Za-z0-9_]/g, '_')}`,
        title: item.title,
        artist: item.artist ?? '',
        album: item.album ?? '',
        artUrl: item.imageUrl ?? '',
        lengthUs: item.durationMs === null ? null : item.durationMs * 1000,
    };
}

export function mprisPosition(player: PlayerState | null, elapsedMs: number): number {
    const progress = player?.progressMs ?? null;
    if (progress === null) return 0;
    const moved = progress + (player?.playing ? elapsedMs : 0);
    const length = player?.item?.durationMs ?? null;
    return (length === null ? moved : Math.min(moved, length)) * 1000;
}
