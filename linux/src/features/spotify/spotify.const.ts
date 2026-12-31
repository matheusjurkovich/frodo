import type {SpotifyKind} from './spotify.types.js';

export const SPOTIFY_API = 'https://api.spotify.com/v1';

export const SEARCH_LIMIT = 10;

export const SEARCH_KINDS: readonly SpotifyKind[] = ['track', 'artist', 'album', 'playlist'];

export const PLAYLISTS_LIMIT = 50;

export const PLAYLIST_ITEMS_LIMIT = 50;

export const SAVED_LIMIT = 50;

export const IMAGE_MIN_WIDTH = 64;

export const DEFAULT_RETRY_SECONDS = 5;
export const MPRIS_TRACK_PATH = '/org/mpris/MediaPlayer2/frodo/track';
