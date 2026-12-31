import type {Language} from './language.types.js';

export const LANGUAGES = ['en', 'pt', 'es', 'ja', 'de', 'fr', 'ko'] as const;
export const LOCALES: Record<Language, string> = {
    en: 'en-US',
    pt: 'pt-BR',
    es: 'es-ES',
    ja: 'ja-JP',
    de: 'de-DE',
    fr: 'fr-FR',
    ko: 'ko-KR',
};
export const LANGUAGE_NAMES: Record<Language, string> = {
    en: 'English',
    pt: 'Português',
    es: 'Español',
    ja: '日本語',
    de: 'Deutsch',
    fr: 'Français',
    ko: '한국어',
};
