import {inLanguage} from '../../../tests/fixtures.js';
import {language, t} from './i18n.js';

describe('i18n', () => {
    it('reads the catalog at the time of use', () => {
        const cancel = (): string => t.common.cancel;
        expect(inLanguage('en', cancel)).toBe('Cancel');
        expect(inLanguage('es', cancel)).toBe('Cancelar');
        expect(cancel()).toBe('Cancelar');
        expect(inLanguage('en', () => t.common.back)).toBe('Back');
    });

    it('goes back to the previous language even when the run throws', () => {
        expect(() =>
            inLanguage('en', () => {
                throw new Error('x');
            }),
        ).toThrowError('x');
        expect(language()).toBe('pt');
    });
});
