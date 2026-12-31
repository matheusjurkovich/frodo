import type {LANGUAGES} from './language.const.js';

export type Language = (typeof LANGUAGES)[number];
export type LanguageChoice = 'auto' | Language;
