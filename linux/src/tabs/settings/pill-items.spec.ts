import {missingItems, showsItemOption} from './pill-items.js';

describe('pill-items', () => {
    it('lista os itens fora da pílula na ordem do catálogo', () => {
        expect(missingItems(['ram', 'clock', 'date', 'notifications', 'network', 'battery'])).toEqual([
            'bluetooth',
            'volume',
            'microphone',
            'do-not-disturb',
            'system',
            'claude-session',
            'claude-weekly',
            'codex-session',
            'codex-weekly',
            'gemini-daily',
            'extensions',
            'github',
            'media',
        ]);
    });

    it('esconde itens de IA desligada', () => {
        expect(missingItems(['clock'], ['codex'])).not.toContain('claude-session');
        expect(missingItems(['clock'], ['codex'])).not.toContain('gemini-daily');
        expect(missingItems(['clock'], ['codex'])).toContain('codex-weekly');
    });

    it('a opção de um item aparece só com ele na pílula', () => {
        expect(showsItemOption('compact', ['clock', 'media'], 'media')).toBeTrue();
        expect(showsItemOption('compact', ['clock'], 'media')).toBeFalse();
        expect(showsItemOption('rotating', ['clock', 'ram'], 'ram')).toBeTrue();
        expect(showsItemOption('compact', ['clock', 'media'], 'ram')).toBeFalse();
    });

    it('no modo mínimo a pílula só tem o relógio, então a opção de cada item some', () => {
        expect(showsItemOption('minimal', ['clock', 'media'], 'media')).toBeFalse();
        expect(showsItemOption('minimal', ['clock', 'ram'], 'ram')).toBeFalse();
    });
});
