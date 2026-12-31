import type {Catalog} from './catalog.types.js';
import {en} from './en.js';
import {es} from './es.js';
import type {Language} from './language.types.js';
import {pt} from './pt.js';

const catalogs: Record<Language, Catalog> = {en, pt, es};
let current: Language = 'en';

export let t: Catalog = en;

export function language(): Language {
    return current;
}

export function setLanguage(next: Language): void {
    current = next;
    t = catalogs[next];
}
