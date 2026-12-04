export const START_TIMEOUT_MS = 30_000;

export const STOP_GRACE_MS = 3_000;

export const IDLE_CHECK_SECONDS = 60;

export const NO_TOKEN = 'Conecte o Spotify nas configurações para usar o player pelo Chrome.';

export const NEEDS_RECONNECT = 'Falta a permissão de tocar pelo Chrome. Em Conta, toque em Reconectar.';

export const SERVE_FAILED = 'Não deu para abrir a página do player neste computador.';

export const SPAWN_FAILED = 'Não deu para abrir o Chrome.';

export const START_TIMEOUT = 'O Chrome não ligou o player do Spotify em 30 s.';

export const EXITED = 'O Chrome fechou o player sozinho.';

export const ERROR_TEXTS: Record<string, string> = {
    initialization: 'O Chrome não conseguiu iniciar o player do Spotify. Confira se o Widevine está ativo nele.',
    authentication: 'O Spotify recusou o login do player pelo Chrome.',
    account: 'O Spotify só deixa o player pelo Chrome tocar com Premium.',
};
