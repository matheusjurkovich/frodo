import {resolveLanguage, systemLanguage} from './language.js';

describe('language', () => {
    it('follows the first system language frodo speaks', () => {
        expect(resolveLanguage('auto', ['pt_BR.UTF-8', 'pt_BR', 'pt', 'C'])).toBe('pt');
        expect(resolveLanguage('auto', ['pt_PT', 'pt', 'C'])).toBe('pt');
        expect(resolveLanguage('auto', ['it_IT', 'it', 'es_ES', 'es', 'C'])).toBe('es');
        expect(resolveLanguage('auto', ['pt_BR.UTF-8@latin', ''])).toBe('pt');
        expect(['ja_JP.UTF-8', 'de_AT', 'fr_CA', 'ko_KR'].map(name => resolveLanguage('auto', [name]))).toEqual(['ja', 'de', 'fr', 'ko']);
    });

    it('falls back to english', () => {
        for (const names of [['fi_FI', 'fi', 'C'], ['C'], []]) expect(resolveLanguage('auto', names)).toBe('en');
    });

    it('keeps an explicit choice', () => {
        expect(resolveLanguage('es', ['pt_BR', 'pt'])).toBe('es');
    });

    it('tells the language of the computer even when frodo does not speak it', () => {
        expect(systemLanguage(['fi_FI.UTF-8', 'fi', 'C'])).toBe('fi');
        expect(systemLanguage(['C'])).toBe('en');
        expect(systemLanguage([])).toBe('en');
    });
});
