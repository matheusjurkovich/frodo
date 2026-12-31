import type {Language} from './language.types.js';

export const LANGUAGES = ['en', 'pt', 'es'] as const;
export const LOCALES: Record<Language, string> = {en: 'en-US', pt: 'pt-BR', es: 'es-ES'};
export const LANGUAGE_NAMES: Record<Language, string> = {en: 'English', pt: 'Português', es: 'Español'};
