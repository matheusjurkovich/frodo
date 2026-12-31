import type {SpotifyStatus} from '../../features/spotify/spotify-service.types.js';
import type {SpotifyKind} from '../../features/spotify/spotify.types.js';

export const KINDS: readonly SpotifyKind[] = ['track', 'artist', 'album', 'playlist'];

export const ACCOUNT_TONE: Partial<Record<SpotifyStatus, string>> = {ready: 'frodo-status-ok', error: 'frodo-status-danger'};

export const TICK_SECONDS = 1;

export const VOLUME_DELAY_MS = 300;

export const SKELETON_ROWS = 5;
