import type {SoloistStatus} from '../../features/spotify/soloist-service.types.js';

export const SOLOIST_DASHBOARD_URL = 'https://developer.spotify.com/dashboard/soloist';

export const IDLE_MINUTES: readonly number[] = [5, 15, 30, 60];

export const SAVED_KEY = '\u25cf'.repeat(16);

export const PLAYER_TONE: Partial<Record<SoloistStatus, string>> = {
    ready: 'frodo-status-ok',
    running: 'frodo-status-ok',
    expired: 'frodo-status-warn',
    crashed: 'frodo-status-warn',
    failed: 'frodo-status-danger',
    unsupported: 'frodo-status-danger',
};

export const SELF_EXPLAINED: readonly SoloistStatus[] = ['unsupported', 'expired'];

export const CLIENT_ID_TONE = {invalid: 'frodo-status-danger', saved: 'frodo-status-ok', empty: ''};

export const COPIED_MS = 2000;
