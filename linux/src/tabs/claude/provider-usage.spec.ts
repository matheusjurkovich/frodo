import {createSettings, inLanguage} from '../../../tests/fixtures.js';
import type {AiProvider} from '../../shared/ai-provider.types.js';
import {providerUsage} from './provider-usage.js';
import type {UsageSources} from './provider-usage.types.js';

describe('providerUsage', () => {
    const settings = createSettings();
    const sources = {
        settings,
        claude: {active: null},
        codex: {available: false, limits: null},
        gemini: {available: true},
    } as unknown as UsageSources;
    const empty = (provider: AiProvider): string => providerUsage(provider, sources).empty();

    it('tells why there is no quota yet in the current language', () => {
        expect(empty('codex')).toBe('Codex não encontrado em ~/.codex');
        expect(inLanguage('en', () => [empty('claude'), empty('codex'), empty('gemini')])).toEqual([
            'Sign in to Claude Code to see the quotas',
            'Codex not found in ~/.codex',
            'Reading the Gemini CLI history…',
        ]);
    });

    it('names the gemini plan by its daily limit', () => {
        settings.geminiDailyLimit = 1000;
        const plan = (): string | null => providerUsage('gemini', sources).plan();
        expect(plan()).toBe('Login Google');
        expect(inLanguage('en', plan)).toBe('Google sign-in');
        settings.geminiDailyLimit = 1500;
        expect(inLanguage('en', plan)).toBe('Standard');
    });
});
