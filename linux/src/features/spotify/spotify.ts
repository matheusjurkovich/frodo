import {count, isRecord, text} from '../../shared/json.js';
import {ERROR_TEXT, MAX_VOLUME, SAVED_URI, SEARCH_LIMIT} from './spotify.const.js';
import type {
    Cluster,
    ContextListing,
    PlaylistPage,
    PlaylistTrack,
    PlayTarget,
    RemoteEndpoint,
    SearchPage,
    SpotifyDevice,
    SpotifyItem,
    SpotifyKind,
    SpotifyPlaylist,
} from './spotify.types.js';

function field(value: unknown, ...path: string[]): unknown {
    let current = value;
    for (const key of path) current = isRecord(current) ? current[key] : undefined;
    return current;
}

function list(value: unknown): unknown[] {
    return Array.isArray(value) ? value : [];
}

function strings(value: unknown): string[] {
    return list(value)
        .map(text)
        .filter((item): item is string => item !== null);
}

function duration(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

function tracksLabel(total: number): string {
    return `${String(total)} ${total === 1 ? 'faixa' : 'faixas'}`;
}

function joined(...parts: (string | null)[]): string {
    return parts.filter((part): part is string => part !== null && part !== '').join(' · ');
}

function parseTrack(value: unknown): SpotifyItem | null {
    const uri = text(field(value, 'uri'));
    if (uri === null) return null;
    return {
        kind: 'track',
        uri,
        title: text(field(value, 'name')) ?? 'Faixa sem nome',
        subtitle: joined(strings(field(value, 'artist_names')).join(', '), text(field(value, 'album_name'))),
        durationMs: duration(field(value, 'duration')),
        imageUrl: text(field(value, 'album_cover_url')),
        contextUri: text(field(value, 'album_uri')),
    };
}

function parseAlbum(value: unknown): SpotifyItem | null {
    const uri = text(field(value, 'uri'));
    if (uri === null) return null;
    const year = count(field(value, 'year'));
    return {
        kind: 'album',
        uri,
        title: text(field(value, 'name')) ?? 'Sem nome',
        subtitle: joined(strings(field(value, 'artist_names')).join(', '), year > 0 ? String(year) : null),
        durationMs: null,
        imageUrl: text(field(value, 'image_url')),
        contextUri: null,
    };
}

function parseArtist(value: unknown): SpotifyItem | null {
    const uri = text(field(value, 'uri'));
    if (uri === null) return null;
    return {
        kind: 'artist',
        uri,
        title: text(field(value, 'name')) ?? 'Sem nome',
        subtitle: 'Artista',
        durationMs: null,
        imageUrl: text(field(value, 'image_url')),
        contextUri: null,
    };
}

function parsePlaylist(value: unknown): SpotifyPlaylist | null {
    const uri = text(field(value, 'uri'));
    if (uri === null) return null;
    const total = count(field(value, 'length'));
    const owner = text(field(value, 'owner_username'));
    return {
        kind: 'playlist',
        uri,
        title: text(field(value, 'name')) ?? 'Sem nome',
        subtitle: joined(typeof field(value, 'length') === 'number' ? tracksLabel(total) : null, owner && `de ${owner}`),
        durationMs: null,
        imageUrl: text(field(value, 'image_url')),
        contextUri: null,
        trackCount: total,
    };
}

const parsers: Record<SpotifyKind, (value: unknown) => SpotifyItem | null> = {
    track: parseTrack,
    artist: parseArtist,
    album: parseAlbum,
    playlist: parsePlaylist,
};

export function searchPath(kind: SpotifyKind, query: string, offset = 0): string {
    const params = [
        `q=${encodeURIComponent(query.trim())}`,
        `offset=${String(Math.max(0, Math.floor(offset)))}`,
        `limit=${String(SEARCH_LIMIT)}`,
    ];
    return `/search/${kind}s?${params.join('&')}`;
}

export function parseSearchPage(kind: SpotifyKind, json: unknown): SearchPage {
    return {
        items: list(field(json, 'items'))
            .map(parsers[kind])
            .filter((item): item is SpotifyItem => item !== null),
        total: count(field(json, 'total')),
    };
}

export function parseLibraryPlaylists(json: unknown): PlaylistPage {
    return {
        items: list(field(json, 'items'))
            .map(parsePlaylist)
            .filter((item): item is SpotifyPlaylist => item !== null),
        total: count(field(json, 'total')),
    };
}

export function parseContextTracks(json: unknown): ContextListing {
    const tracks: PlaylistTrack[] = [];
    for (const entry of list(field(json, 'tracks'))) {
        const track = parseTrack(field(entry, 'track'));
        if (track === null) continue;
        tracks.push({
            uri: track.uri,
            title: track.title,
            artist: strings(field(entry, 'track', 'artist_names')).join(', '),
            durationMs: track.durationMs,
        });
    }
    return {
        ready: field(json, 'ready') === true,
        length: count(field(json, 'length')),
        cached: count(field(json, 'cached')),
        tracks,
    };
}

export function volumePercent(volume: number): number {
    return Math.round((Math.min(MAX_VOLUME, Math.max(0, volume)) / MAX_VOLUME) * 100);
}

export function volumeFromPercent(percent: number): number {
    return Math.round((Math.min(100, Math.max(0, percent)) / 100) * MAX_VOLUME);
}

function parseDevice(value: unknown): SpotifyDevice | null {
    const id = text(field(value, 'id'));
    const name = text(field(value, 'name'));
    if (id === null || name === null || field(value, 'is_self') === true) return null;
    const volume = field(value, 'volume');
    return {
        id,
        name,
        type: text(field(value, 'type')) ?? 'dispositivo',
        active: field(value, 'is_active') === true,
        restricted: field(value, 'can_transfer') !== true || field(value, 'is_offline') === true,
        volume: typeof volume === 'number' ? volumePercent(volume) : null,
    };
}

export function parseCluster(json: unknown): Cluster {
    const devices = list(field(json, 'devices'))
        .map(parseDevice)
        .filter((device): device is SpotifyDevice => device !== null);
    const active = devices.find(device => device.active) ?? null;
    if (active === null) return {devices, player: null};
    const now = field(json, 'now_playing');
    const uri = text(field(now, 'track_uri'));
    const position = field(now, 'position');
    return {
        devices,
        player: {
            device: active,
            playing: field(now, 'playing') === true && field(now, 'paused') !== true,
            progressMs: typeof position === 'number' ? position : null,
            contextUri: text(field(now, 'context_uri')),
            item:
                uri === null
                    ? null
                    : {
                          kind: 'track',
                          uri,
                          title: text(field(now, 'track_name')) ?? 'Faixa sem nome',
                          subtitle: joined(text(field(now, 'artist_name')), text(field(now, 'album_name'))),
                          durationMs: duration(field(now, 'duration')),
                          imageUrl: null,
                          contextUri: text(field(now, 'context_uri')),
                      },
        },
    };
}

export function parseUsername(json: unknown): string | null {
    return text(field(json, 'username'));
}

export function targetDevice(devices: readonly SpotifyDevice[]): SpotifyDevice | null {
    return devices.find(device => device.active) ?? devices.find(device => !device.restricted) ?? null;
}

export function remoteUri(uri: string, username: string | null): string {
    return uri === SAVED_URI && username !== null ? `spotify:user:${username}:collection` : uri;
}

export function commandBody(deviceId: string, endpoint: RemoteEndpoint, extra: Record<string, string | number> = {}): string {
    return JSON.stringify({device_id: deviceId, endpoint, ...extra});
}

export function playTargetFor(item: SpotifyItem): PlayTarget {
    if (item.kind === 'track' && item.contextUri !== null) return {uri: item.contextUri, skipTo: item.uri};
    return {uri: item.uri};
}

export function errorMessage(status: number, path: string): string {
    if (status === 404 && path.startsWith('/search/')) return ERROR_TEXT.searchUnavailable;
    if (status === 429) return ERROR_TEXT.rateLimited;
    if (status === 0 || status === 204 || status >= 500) return ERROR_TEXT.offline;
    return ERROR_TEXT.refused;
}

export function formatDuration(ms: number | null): string {
    if (ms === null) return '';
    const total = Math.round(ms / 1000);
    return `${String(Math.floor(total / 60))}:${String(total % 60).padStart(2, '0')}`;
}
