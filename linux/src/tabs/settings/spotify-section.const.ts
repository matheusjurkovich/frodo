import type {SpotifyStatus} from '../../features/spotify/spotify-service.types.js';
import type {SpotifyPlayer} from '../../settings/schema-values.types.js';
import type {NumberOption} from './settings-rows.types.js';

export const PLAYER_OPTIONS: readonly {id: SpotifyPlayer; label: string}[] = [
    {id: 'app', label: 'App'},
    {id: 'librespot', label: 'librespot'},
];

export const PLAYER_HINTS: Record<SpotifyPlayer, string> = {
    app: 'App do Spotify. O frodo abre o app quando você dá play e a janela aparece.',
    librespot: 'Player do frodo, experimental. Toca em segundo plano, sem janela, e liga quando você dá play.',
};

export const IDLE_OPTIONS: readonly NumberOption[] = [
    {id: 5, label: '5 min'},
    {id: 15, label: '15 min'},
    {id: 30, label: '30 min'},
    {id: 60, label: '1 h'},
];

export const ACCOUNT_TEXT: Record<SpotifyStatus, string> = {
    'no-client-id': 'Salve o Client ID abaixo para conectar',
    'signed-out': 'Não conectado',
    connecting: 'Esperando o login no navegador…',
    ready: 'Conectado · pesquisa, playlists e player',
    error: 'Sem conexão com o Spotify',
};

export const DISCONNECT_QUESTION =
    'Desconectar o Spotify? A pesquisa e as playlists somem da aba e o login é apagado do chaveiro. O player deste computador continua funcionando.';

export const REMOVE_QUESTION =
    'Remover o player? O programa e o login dele são apagados deste computador. O frodo volta a abrir o app do Spotify.';

export const PLAYER_NOTE =
    'Experimental. O player é o go-librespot, um programa não oficial: toca com o app do Spotify fechado, gasta uns 25 MB de memória e exige Premium. Se o Spotify recusar a chave das faixas, o frodo desliga o player e toca pelo app.';

export const STEPS = [
    '1. Crie um app no painel de desenvolvedor do Spotify e marque Web API.',
    '2. Em Redirect URIs, cadastre o endereço de retorno abaixo.',
    '3. Copie o Client ID do app e cole aqui.',
].join('\n');

export const CLIENT_ID_HINTS = {
    invalid: 'O Client ID tem 32 caracteres, só números e letras de a a f.',
    saved: 'Salvo. O Client ID não é segredo; o login fica no chaveiro do GNOME.',
    empty: 'Fica em Settings, no app que você criou no painel.',
};

export const COPIED_MS = 2000;

export const RECONNECT_TEXT = 'Conectado · reconecte para liberar as músicas curtidas';
