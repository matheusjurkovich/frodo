import {LANGUAGES} from './language.const.js';
import type {Language, LanguageChoice} from './language.types.js';

function codes(systemNames: readonly string[]): string[] {
    return systemNames.map(name => (/^[a-z]+/i.exec(name)?.[0] ?? '').toLowerCase()).filter(code => !['', 'c', 'posix'].includes(code));
}

export function resolveLanguage(choice: LanguageChoice, systemNames: readonly string[]): Language {
    if (choice !== 'auto') return choice;
    for (const code of codes(systemNames)) {
        const known = LANGUAGES.find(language => language === code);
        if (known) return known;
    }
    return 'en';
}

export function systemLanguage(systemNames: readonly string[]): string {
    return codes(systemNames)[0] ?? 'en';
}
