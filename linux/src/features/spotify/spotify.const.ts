import type {SpotifyErrorKind, SpotifyKind} from './spotify.types.js';

export const SPOTIFY_API = 'https://api.spotify.com/v1';

export const SEARCH_LIMIT = 10;

export const SEARCH_KINDS: readonly SpotifyKind[] = ['track', 'artist', 'album', 'playlist'];

export const PLAYLISTS_LIMIT = 50;

export const PLAYLIST_ITEMS_LIMIT = 50;

export const SAVED_LIMIT = 50;

export const IMAGE_MIN_WIDTH = 64;

export const ERROR_TEXT: Record<SpotifyErrorKind, string> = {
    unauthorized: 'O Spotify pediu para entrar de novo.',
    premium: 'O Spotify só deixa controlar o player com Premium.',
    'not-allowed': 'Esta conta não está na lista de usuários do seu app do Spotify.',
    'no-device': 'Nenhum Spotify aberto para tocar.',
    'rate-limited': 'Muitas chamadas ao Spotify, aguarde.',
    offline: 'Sem conexão com o Spotify.',
    other: 'O Spotify recusou o pedido.',
};

export const DEFAULT_RETRY_SECONDS = 5;
export const MPRIS_TRACK_PATH = '/org/mpris/MediaPlayer2/frodo/track';
