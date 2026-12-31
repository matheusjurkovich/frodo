import {inLanguage} from '../../../tests/fixtures.js';
import {githubGate} from './github-gate.js';

describe('githubGate', () => {
    it('sem login e com o gh instalado, a ação principal entra pelo terminal', () => {
        const gate = githubGate('signed-out', true, '');
        expect(gate?.primary).toBe('login');
        expect(gate?.body).toContain('GitHub CLI');
    });

    it('sem login e sem poder usar o gh, manda colar o token nas configurações', () => {
        const gate = githubGate('signed-out', false, '');
        expect(gate?.primary).toBe('settings');
        expect(gate?.body).toContain('token pessoal');
    });

    it('desligado e sem repositório levam às configurações, mesmo com o gh instalado', () => {
        expect(githubGate('disabled', true, '')?.primary).toBe('settings');
        expect(githubGate('no-repos', true, '')?.primary).toBe('settings');
    });

    it('sem conexão explica e não oferece botão', () => {
        expect(githubGate('offline', true, '')).toEqual({
            title: 'Não deu para buscar seus PRs',
            body: 'Sem conexão com o GitHub. Tento de novo em alguns minutos.',
            primary: null,
        });
    });

    it('recusa do GitHub mostra o motivo', () => {
        expect(githubGate('error', true, 'HTTP 403')).toEqual({
            title: 'Não deu para buscar seus PRs',
            body: 'O GitHub recusou a consulta (HTTP 403). Tento de novo sozinho.',
            primary: 'settings',
        });
    });

    it('carregando, conectado e token recusado têm outra tela', () => {
        for (const status of ['loading', 'ok', 'bad-token'] as const) expect(githubGate(status, true, '')).toBeNull();
    });
});

describe('github gate per language', () => {
    it('explains what is missing in the current language', () => {
        expect(inLanguage('en', () => githubGate('no-repos', true, ''))).toEqual({
            title: 'No repository chosen',
            body: 'Add a repository or change Follow to “All mine”.',
            primary: 'settings',
        });
        expect(inLanguage('en', () => githubGate('error', true, 'HTTP 403')?.body)).toBe(
            'GitHub refused the request (HTTP 403). It will be tried again on its own.',
        );
    });
});
