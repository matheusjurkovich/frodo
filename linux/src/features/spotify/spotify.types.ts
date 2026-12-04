export type SpotifyKind = 'track' | 'artist' | 'album' | 'playlist';

export interface SpotifyItem {
    readonly kind: SpotifyKind;
    readonly uri: string;
    readonly title: string;
    readonly subtitle: string;
    readonly durationMs: number | null;
    readonly imageUrl: string | null;
    readonly contextUri: string | null;
}

export interface SpotifyPlaylist extends SpotifyItem {
    readonly trackCount: number;
}

export interface SearchPage {
    readonly items: readonly SpotifyItem[];
    readonly total: number;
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
    readonly total: number;
}

export interface PlaylistTrack {
    readonly uri: string;
    readonly title: string;
    readonly artist: string;
    readonly durationMs: number | null;
}

export interface ContextListing {
    readonly ready: boolean;
    readonly length: number;
    readonly cached: number;
    readonly tracks: PlaylistTrack[];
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
    readonly device: SpotifyDevice;
    readonly playing: boolean;
    readonly progressMs: number | null;
    readonly item: SpotifyItem | null;
    readonly contextUri: string | null;
}

export interface Cluster {
    readonly devices: readonly SpotifyDevice[];
    readonly player: PlayerState | null;
}

export interface SpotifyAccount {
    readonly id: string;
    readonly name: string;
}

export interface PlayTarget {
    readonly uri: string;
    readonly skipTo?: string;
}

export interface SavedTracks {
    readonly tracks: PlaylistTrack[];
    readonly total: number;
}

export type RemoteEndpoint = 'pause' | 'resume' | 'skip_next' | 'skip_prev' | 'set_volume' | 'play';
