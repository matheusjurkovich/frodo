import type {GitHubStatus} from '../../features/github/github-service.types.js';
import {errorText} from '../../features/github/github.js';
import {GATE_FAILED, GATE_TITLE} from './github-gate.const.js';
import type {GitHubGate} from './github-gate.types.js';

export function githubGate(status: GitHubStatus, canLogin: boolean, error: string): GitHubGate | null {
    switch (status) {
        case 'signed-out':
            return canLogin
                ? {
                      title: GATE_TITLE,
                      body: 'O frodo usa o login do GitHub CLI. Entre pelo terminal ou cole um token pessoal nas configurações.',
                      primary: 'login',
                  }
                : {
                      title: GATE_TITLE,
                      body: 'Cole um token pessoal nas configurações. Ele só precisa ler pull requests e checks.',
                      primary: 'settings',
                  };
        case 'disabled':
            return {title: GATE_TITLE, body: 'O GitHub está desligado. Conecte em Configurações › GitHub.', primary: 'settings'};
        case 'no-repos':
            return {
                title: 'Nenhum repositório escolhido',
                body: 'Adicione um repositório ou troque Acompanhar para “Todos os meus”.',
                primary: 'settings',
            };
        case 'offline':
            return {title: GATE_FAILED, body: 'Sem conexão com o GitHub. Tento de novo em alguns minutos.', primary: null};
        case 'error':
            return {title: GATE_FAILED, body: errorText(error, false), primary: 'settings'};
        case 'loading':
        case 'ok':
        case 'bad-token':
            return null;
    }
}
