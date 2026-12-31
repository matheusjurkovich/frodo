import type {Catalog} from './catalog.types.js';
import {de} from './de.js';
import {en} from './en.js';
import {es} from './es.js';
import {fr} from './fr.js';
import {ja} from './ja.js';
import {ko} from './ko.js';
import type {Language} from './language.types.js';
import {pt} from './pt.js';

const catalogs: Record<Language, Catalog> = {en, pt, es, ja, de, fr, ko};
let current: Language = 'en';

export let t: Catalog = en;

export function language(): Language {
    return current;
}

export function setLanguage(next: Language): void {
    current = next;
    t = catalogs[next];
}
