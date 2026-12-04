import type {SpotifyKind} from './spotify.types.js';

export const SEARCH_LIMIT = 10;

export const SEARCH_KINDS: readonly SpotifyKind[] = ['track', 'artist', 'album', 'playlist'];

export const PLAYLISTS_LIMIT = 50;

export const SAVED_URI = 'spotify:collection:tracks';

export const MAX_VOLUME = 65535;

export const ERROR_TEXT = {
    offline: 'O player do frodo não respondeu. Tente de novo.',
    rateLimited: 'Muitas chamadas ao Spotify, aguarde.',
    searchUnavailable: 'A busca chega com a próxima versão do player.',
    refused: 'O Spotify recusou o pedido.',
};
