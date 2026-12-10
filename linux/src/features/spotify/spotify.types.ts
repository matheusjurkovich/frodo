export type SpotifyKind = 'track' | 'artist' | 'album' | 'playlist';
export type RepeatMode = 'off' | 'context' | 'track';
export type SpotifyErrorKind = 'unauthorized' | 'premium' | 'not-allowed' | 'no-device' | 'rate-limited' | 'offline' | 'other';

export interface SpotifyImage {
    readonly url: string;
    readonly width: number;
}

export interface SpotifyItem {
    readonly kind: SpotifyKind;
    readonly id: string;
    readonly uri: string;
    readonly title: string;
    readonly subtitle: string;
    readonly durationMs: number | null;
    readonly imageUrl: string | null;
    readonly album?: string;
    readonly artist?: string;
}

export interface SpotifyPlaylist extends SpotifyItem {
    readonly ownerId: string;
    readonly collaborative: boolean;
    readonly trackCount: number;
}

export interface SearchResults {
    readonly track: readonly SpotifyItem[];
    readonly artist: readonly SpotifyItem[];
    readonly album: readonly SpotifyItem[];
    readonly playlist: readonly SpotifyItem[];
    readonly total: Readonly<Record<SpotifyKind, number>>;
}

export interface PlaylistPage {
    readonly items: readonly SpotifyPlaylist[];
    readonly next: string | null;
}

export interface PlaylistTrack {
    readonly uri: string;
    readonly title: string;
    readonly artist: string;
    readonly durationMs: number | null;
}

export interface SpotifyDevice {
    readonly id: string;
    readonly name: string;
    readonly type: string;
    readonly active: boolean;
    readonly restricted: boolean;
    readonly volume: number | null;
}

export interface PlayerState {
    readonly device: SpotifyDevice | null;
    readonly playing: boolean;
    readonly shuffle: boolean;
    readonly repeat: RepeatMode;
    readonly progressMs: number | null;
    readonly item: SpotifyItem | null;
    readonly contextUri: string | null;
}

export interface PlayerPatch {
    readonly playing?: boolean;
    readonly shuffle?: boolean;
    readonly repeat?: RepeatMode;
    readonly volume?: number;
}

export interface SpotifyAccount {
    readonly id: string;
    readonly name: string;
}

export type PlayTarget =
    | {readonly kind: 'tracks'; readonly uris: readonly string[]; readonly offsetUri?: string}
    | {readonly kind: 'context'; readonly uri: string; readonly offsetUri?: string};

export interface SpotifyError {
    readonly kind: SpotifyErrorKind;
    readonly message: string;
    readonly retryAfterSeconds: number | null;
}

export interface SavedTracks {
    readonly tracks: PlaylistTrack[];
    readonly total: number;
}

export type MprisStatus = 'Playing' | 'Paused' | 'Stopped';

export interface MprisMetadata {
    readonly trackId: string;
    readonly title: string;
    readonly artist: string;
    readonly album: string;
    readonly artUrl: string;
    readonly lengthUs: number | null;
}
