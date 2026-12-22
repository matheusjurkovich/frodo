import type {GitHubStatus} from '../../features/github/github-service.types.js';
import type {GitHubAlertKind, GitHubAuthMode, GitHubScope} from '../../settings/schema-values.types.js';
import type {NumberOption} from './settings-rows.types.js';

export const AUTH_OPTIONS: readonly {id: GitHubAuthMode; label: string}[] = [
    {id: 'gh', label: 'GitHub CLI'},
    {id: 'token', label: 'Token'},
];

export const AUTH_HINTS: Record<GitHubAuthMode, string> = {
    gh: 'Usa o login que o gh já tem nesta máquina',
    token: 'Token pessoal com leitura de pull requests, guardado no chaveiro do GNOME',
};

const CONNECTED = 'Conectado · só leitura de PRs e checks';

export const ACCOUNT_TEXT: Record<Exclude<GitHubStatus, 'signed-out'>, string> = {
    disabled: 'Não conectado',
    loading: 'Conectando…',
    'bad-token': 'Token recusado. Entre de novo no gh ou cole outro token',
    'no-repos': CONNECTED,
    ok: CONNECTED,
    offline: CONNECTED,
    error: CONNECTED,
};

export const ACCOUNT_TONE: Partial<Record<GitHubStatus, string>> = {ok: 'frodo-status-ok', 'bad-token': 'frodo-status-danger'};

export const SIGNED_OUT_TEXT: Record<GitHubAuthMode, string> = {
    gh: 'Sem login no gh. Rode gh auth login no terminal ou use Token',
    token: 'Cole um token abaixo para conectar',
};

export const DISCONNECT_QUESTION: Record<GitHubAuthMode, string> = {
    gh: 'Desconectar o GitHub? A aba para de atualizar. O login do gh continua no terminal.',
    token: 'Desconectar o GitHub? A aba para de atualizar e o token é apagado do chaveiro.',
};

export const SCOPE_OPTIONS: readonly {id: GitHubScope; label: string}[] = [
    {id: 'mine', label: 'Todos os meus'},
    {id: 'list', label: 'Só estes'},
];

export const ALERT_ROWS: readonly {id: GitHubAlertKind; label: string; sub: string}[] = [
    {id: 'conflict', label: 'PR com conflito', sub: 'A base mudou e o merge não sai sozinho'},
    {id: 'changes', label: 'Alterações pedidas', sub: 'Alguém revisou e pediu mudanças'},
    {id: 'ci', label: 'CI falhando', sub: 'Algum check do seu PR falhou'},
    {id: 'review', label: 'Revisão pedida a você', sub: 'Alguém pediu sua revisão num PR'},
];

export const POLL_OPTIONS: readonly NumberOption[] = [
    {id: 2, label: '2 min'},
    {id: 5, label: '5 min'},
    {id: 10, label: '10 min'},
    {id: 15, label: '15 min'},
];
