import type {SpotifyStatus} from '../../features/spotify/spotify-service.types.js';
import type {SpotifyPlayer} from '../../settings/schema-values.types.js';
import type {NumberOption} from './settings-rows.types.js';

export const PLAYER_OPTIONS: readonly {id: SpotifyPlayer; label: string}[] = [
    {id: 'app', label: 'App'},
    {id: 'browser', label: 'Chrome'},
    {id: 'spotifyd', label: 'spotifyd'},
];

export const PLAYER_HINTS: Record<SpotifyPlayer, string> = {
    app: 'App do Spotify. O frodo abre o app quando você dá play e a janela aparece.',
    browser: 'Chrome escondido. Toca pelo player web do Spotify num Chrome sem janela, que liga quando você dá play.',
    spotifyd: 'Player do frodo, experimental. Toca em segundo plano, sem janela, e liga quando você dá play.',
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
    'Experimental. O player é o spotifyd, um programa não oficial: toca com o app do Spotify fechado e exige Premium. Em muitas contas recentes o Spotify recusa a chave das faixas e nada toca; quando isso acontece, o frodo desliga o player e toca pelo app.';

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

export const BROWSER_NOTE =
    'Usa o Chrome ou Chromium deste computador com um perfil próprio, sem mexer no seu. Gasta uns 400 MB de memória enquanto está ligado (o monitor do sistema mostra perto de 1 GB porque soma o que os processos dividem). Se o player não ligar, o frodo abre o app do Spotify.';

export const BROWSER_TEXTS = {
    missing: 'Chrome ou Chromium não encontrado',
    ready: 'Pronto · desligado agora',
    starting: 'Ligando o Chrome escondido…',
    running: 'Pronto · ligado agora',
    failed: 'Não ligou',
};

export const RECONNECT_TEXT = 'Conectado · reconecte para liberar as músicas curtidas e o player pelo Chrome';
