import type {SpotifyKind} from '../../features/spotify/spotify.types.js';

export const KIND_OPTIONS: readonly {id: SpotifyKind; label: string}[] = [
    {id: 'track', label: 'Músicas'},
    {id: 'artist', label: 'Artistas'},
    {id: 'album', label: 'Álbuns'},
    {id: 'playlist', label: 'Playlists'},
];

export const PLAY_PREFIX: Record<SpotifyKind, string> = {
    track: 'Tocar a música',
    artist: 'Tocar as mais ouvidas de',
    album: 'Tocar o álbum',
    playlist: 'Tocar a playlist',
};

export const SEARCH_DELAY_MS = 400;

export const MIN_QUERY = 2;

export const GATE = {
    noPlayer: {
        title: 'Instale o player para usar o Spotify aqui',
        body: 'O frodo entra na sua conta pelo go-librespot, um programa pequeno que fica em segundo plano. Instale em Configurações › Spotify.',
        primary: 'Abrir configurações do Spotify',
    },
    signedOut: {
        title: 'Entre com o Spotify para controlar a música',
        body: 'Com a conta conectada, você escolhe playlists, troca de dispositivo e controla o que toca no celular ou no app oficial.',
        primary: 'Entrar com o Spotify',
    },
    connecting: {
        title: 'Termine o login no navegador',
        body: 'Abrimos o pareamento do Spotify no seu navegador. Esta aba atualiza sozinha quando você aprovar.',
        primary: 'Abrir o navegador de novo',
    },
};

export const LOGIN_EXPIRES = 'O pedido de login expira em 5 min.';

export const MORE_RESULTS = 'Mais resultados';

export const LOADING_MORE = 'Carregando mais 10…';

export const SEARCH_FAILED = 'A pesquisa falhou.';

export const NO_RESULTS = 'Nada encontrado neste tipo.';

export const NO_PLAYLISTS = 'Nenhuma playlist na sua conta.';

export const NOTHING_PLAYING = 'Nada tocando. Abra o Spotify no celular ou no computador e escolha uma playlist.';

export const NO_DEVICES = 'Nenhum Spotify aberto';

export const TICK_SECONDS = 1;

export const VOLUME_DELAY_MS = 300;

export const SAVED_TITLE = 'Músicas curtidas';
