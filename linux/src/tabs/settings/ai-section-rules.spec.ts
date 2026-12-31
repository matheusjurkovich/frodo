import {inLanguage} from '../../../tests/fixtures.js';
import {folderProblem, geminiLimitHint, hookText, renamedProfiles} from './ai-section-rules.js';

const PROFILES = [
    {id: 'a', label: 'Pessoal', configDir: '/home/demo/.claude'},
    {id: 'b', label: 'Trabalho', configDir: '/home/demo/.claude-trabalho'},
];

describe('regras da seção IA', () => {
    it('renomeia só o perfil editado, sem os espaços das pontas', () => {
        expect(renamedProfiles(PROFILES, 'b', '  Field  ')).toEqual([
            {id: 'a', label: 'Pessoal', configDir: '/home/demo/.claude'},
            {id: 'b', label: 'Field', configDir: '/home/demo/.claude-trabalho'},
        ]);
    });

    it('não grava nome vazio, igual ao salvo ou de perfil que já saiu da lista', () => {
        expect(renamedProfiles(PROFILES, 'a', '   ')).toBeNull();
        expect(renamedProfiles(PROFILES, 'a', 'Pessoal ')).toBeNull();
        expect(renamedProfiles(PROFILES, 'c', 'Novo')).toBeNull();
    });

    it('explica por que a pasta do perfil novo não serve', () => {
        expect(folderProblem('', false, PROFILES)).toBe('Não achei essa pasta. Confira o caminho.');
        expect(folderProblem('/home/demo/nada', false, PROFILES)).toBe('Não achei essa pasta. Confira o caminho.');
        expect(folderProblem('/home/demo/.claude', true, PROFILES)).toBe('Esse perfil já está na lista.');
        expect(folderProblem('/home/demo/.claude-novo', true, PROFILES)).toBeNull();
    });

    it('pede para reiniciar o assistente só logo depois de instalar o hook', () => {
        expect(hookText('claude', false)).toBe('Hook em ~/.claude/settings.json.');
        expect(hookText('codex', true)).toBe('Hook em ~/.codex/hooks.json. Reinicie o Codex para valer.');
    });
});

describe('AI section rules per language', () => {
    it('explains the folder and the hook in the current language', () => {
        expect(inLanguage('en', () => folderProblem('', false, PROFILES))).toBe('That folder was not found. Check the path.');
        expect(inLanguage('en', () => hookText('codex', true))).toBe('Hook in ~/.codex/hooks.json. Restart Codex for it to take effect.');
    });

    it('writes the gemini limits with the numbers of each language', () => {
        expect(geminiLimitHint()).toContain('1.000 no login com Google');
        expect(inLanguage('en', geminiLimitHint)).toContain('1,000 with a Google sign-in');
    });
});
