export const AUTHORIZE_URL = 'https://accounts.spotify.com/authorize';

export const TOKEN_URL = 'https://accounts.spotify.com/api/token';

export const CALLBACK_PORT = 43117;

export const CALLBACK_PATH = '/callback';

export const REDIRECT_URI = `http://127.0.0.1:${CALLBACK_PORT}${CALLBACK_PATH}`;

export const SCOPES = [
    'user-read-playback-state',
    'user-modify-playback-state',
    'user-read-currently-playing',
    'playlist-read-private',
    'playlist-read-collaborative',
    'user-library-read',
    'streaming',
    'user-read-email',
    'user-read-private',
];

export const REFRESH_MARGIN_MS = 60_000;

export const CLIENT_ID_PATTERN = /^[0-9a-f]{32}$/i;

export const DASHBOARD_URL = 'https://developer.spotify.com/dashboard';

export const BASE64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
