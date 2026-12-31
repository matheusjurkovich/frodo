import type {GitHubStatus} from '../../features/github/github-service.types.js';
import {errorText} from '../../features/github/github.js';
import type {GitHubGate} from './github-gate.types.js';
import {t} from '../../shared/i18n/i18n.js';

export function githubGate(status: GitHubStatus, canLogin: boolean, error: string): GitHubGate | null {
    switch (status) {
        case 'signed-out':
            return canLogin
                ? {
                      title: t.github.gate.connect,
                      body: t.github.gate.cliLogin,
                      primary: 'login',
                  }
                : {
                      title: t.github.gate.connect,
                      body: t.github.gate.pasteToken,
                      primary: 'settings',
                  };
        case 'disabled':
            return {title: t.github.gate.connect, body: t.github.gate.disabled, primary: 'settings'};
        case 'no-repos':
            return {
                title: t.github.gate.noRepos,
                body: t.github.gate.noReposBody,
                primary: 'settings',
            };
        case 'offline':
            return {title: t.github.gate.failed, body: t.github.gate.offline, primary: null};
        case 'error':
            return {title: t.github.gate.failed, body: errorText(error, false), primary: 'settings'};
        case 'loading':
        case 'ok':
        case 'bad-token':
            return null;
    }
}
