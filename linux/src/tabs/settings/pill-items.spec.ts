import {missingItems, showsMediaOption} from './pill-items.js';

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

    it('a opção da mídia aparece só com o item na pílula', () => {
        expect(showsMediaOption('compact', ['clock', 'media'])).toBeTrue();
        expect(showsMediaOption('compact', ['clock'])).toBeFalse();
    });

    it('no modo mínimo a pílula só tem o relógio, então a opção da mídia some', () => {
        expect(showsMediaOption('minimal', ['clock', 'media'])).toBeFalse();
    });
});
