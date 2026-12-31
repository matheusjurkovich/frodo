import type {SpotifyStatus} from '../../features/spotify/spotify-service.types.js';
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

export const GATE = {
    signedOut: {
        title: 'Conecte o Spotify para pesquisar e tocar',
        body: [
            'Com a conta conectada, você pesquisa músicas, escolhe playlists e troca o dispositivo daqui.',
            'Precisa de um app gratuito no painel do Spotify; o passo a passo está nas configurações.',
        ].join(' '),
        primary: 'Conectar o Spotify',
    },
    noClientId: {
        title: 'Crie o app do Spotify para conectar',
        body: 'O Spotify pede um Client ID do seu próprio app. O passo a passo leva dois minutos e está nas configurações.',
        primary: 'Abrir configurações do Spotify',
    },
    connecting: {
        title: 'Termine o login no navegador',
        body: 'Abrimos a página de autorização do Spotify no seu navegador. Esta aba atualiza sozinha quando você autorizar.',
        primary: 'Abrir o navegador de novo',
    },
};

export const ACCOUNT_TEXT: Record<SpotifyStatus, string> = {
    'no-client-id': 'Não conectado',
    'signed-out': 'Não conectado',
    connecting: 'Esperando o login no navegador',
    ready: 'Conectado ao Spotify',
    error: 'Sem conexão com o Spotify',
};

export const ACCOUNT_TONE: Partial<Record<SpotifyStatus, string>> = {ready: 'frodo-status-ok', error: 'frodo-status-danger'};

export const RECONNECT_TEXT = 'Reconecte para ver as curtidas';

export const LOGIN_EXPIRES = 'O pedido de login expira em 5 min.';

export const PLAYLISTS_HINT =
    'Playlists de outras pessoas tocam inteiras; o Spotify só mostra a lista de faixas das suas e das colaborativas.';

export const MORE_RESULTS = 'Mais resultados';

export const LOADING_MORE = 'Carregando mais 10…';

export const SEARCH_FAILED = 'A pesquisa falhou.';

export const SEARCHING = 'Pesquisando…';

export const LOADING_TRACKS = 'Carregando as faixas…';

export const PLAY_FAILED = 'Não deu para tocar';

export const PLAYING_NOW = 'Tocando agora';

export const DEVICE_TYPES: Record<string, string> = {
    Computer: 'Computador',
    Smartphone: 'Celular',
    Tablet: 'Tablet',
    Speaker: 'Caixa de som',
    TV: 'TV',
    AVR: 'Receiver',
    STB: 'TV box',
    AudioDongle: 'Adaptador de áudio',
    GameConsole: 'Videogame',
    CastVideo: 'Chromecast',
    CastAudio: 'Chromecast de áudio',
    Automobile: 'Carro',
    Smartwatch: 'Relógio',
};

export const OTHER_DEVICE = 'Outro dispositivo';

export const NO_RESULTS = 'Nada encontrado neste tipo.';

export const NO_PLAYLISTS = 'Nenhuma playlist na sua conta.';

export const NOTHING_PLAYING = 'Nada tocando agora.';

export const STARTING_PLAYER = 'Ligando o player…';

export const LOCAL_NAME = 'Este computador (frodo)';

export const LOCAL_SUB = 'Player do frodo · liga ao tocar';

export const LOCAL_SETUP = 'Player do frodo · configure em Configurações › Spotify';

export const TICK_SECONDS = 1;

export const VOLUME_DELAY_MS = 300;

export const SAVED_TITLE = 'Músicas curtidas';

export const SAVED_RECONNECT = 'Toque em Reconectar em Configurações › Spotify para ver';

export const SKELETON_ROWS = 5;
