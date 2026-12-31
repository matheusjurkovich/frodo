import type {SoloistStatus} from '../../features/spotify/soloist-service.types.js';
import type {SpotifyStatus} from '../../features/spotify/spotify-service.types.js';
import type {NumberOption} from './settings-rows.types.js';

export const SOLOIST_DASHBOARD_URL = 'https://developer.spotify.com/dashboard/soloist';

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

export const REMOVE_QUESTION = 'Remover o player? O programa, a chave e o pareamento dele são apagados deste computador.';

export const PLAYER_NOTE = [
    'O player é o Spotify Soloist, o cliente oficial do Spotify sem janela: uns 30 MB parado e 50 MB tocando.',
    'O frodo só baixa do servidor do Spotify quando você toca em Instalar ou Atualizar; cada versão expira em 90 dias.',
    'A chave é sua: crie em developer.spotify.com/dashboard/soloist com a conta Premium.',
].join(' ');

export const KEY_HINTS = {
    empty: 'Cole a chave do Soloist e salve. Ela fica só neste computador.',
    saved: 'Chave salva. Para trocar, cole a nova e salve.',
};

export const KEY_PLACEHOLDER = {empty: 'Chave do Soloist', saved: '\u25cf'.repeat(16)};

export const PLAYER_TONE: Partial<Record<SoloistStatus, string>> = {
    ready: 'frodo-status-ok',
    running: 'frodo-status-ok',
    expired: 'frodo-status-warn',
    crashed: 'frodo-status-warn',
    failed: 'frodo-status-danger',
    unsupported: 'frodo-status-danger',
};

export const SELF_EXPLAINED: readonly SoloistStatus[] = ['unsupported', 'expired'];

export const PAIR_HINT = 'Escolha “frodo” nos dispositivos do app do Spotify (celular ou computador, mesma rede). É uma vez só.';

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

export const CLIENT_ID_TONE = {invalid: 'frodo-status-danger', saved: 'frodo-status-ok', empty: ''};

export const COPIED_MS = 2000;

export const RECONNECT_TEXT = 'Conectado · reconecte para liberar as músicas curtidas';
