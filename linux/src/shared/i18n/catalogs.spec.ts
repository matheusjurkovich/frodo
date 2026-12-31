import type {Catalog} from './catalog.types.js';
import {en} from './en.js';
import {es} from './es.js';
import type {Language} from './language.types.js';
import {pt} from './pt.js';

const PROPER_NAMES: readonly string[] = [
    'github.filters.ci',
    'spotify.deviceTypes.CastVideo',
    'tabs.github',
    'tabs.spotify',
    'pill.quotaNames.gemini-daily',
    'pill.quotaLevels.ok',
    'settings.sections.github',
    'settings.sections.spotify',
    'settings.pill.items.bluetooth',
    'settings.pill.items.ram',
    'settings.pill.items.github',
    'settings.github.authModes.gh',
    'native.wifi',
    'native.wifiDevice',
    'native.bluetooth',
];

const SAME_TEXT: Record<Exclude<Language, 'en'>, readonly string[]> = {
    pt: [
        'common.volume',
        'format.hour',
        'format.seconds',
        'format.minutes',
        'format.hours',
        'format.hoursMinutes',
        'format.days',
        'format.daysHours',
        'format.weekdayLetters.2',
        'format.weekdayLetters.6',
        'meters.quotaPeriods.session',
        'github.checks',
        'spotify.playlists',
        'spotify.kinds.playlist',
        'spotify.deviceTypes.Tablet',
        'spotify.deviceTypes.TV',
        'spotify.deviceTypes.AVR',
        'spotify.deviceTypes.STB',
        'tabs.mixerShort',
        'pill.battery',
        'pill.weekSuffix',
        'general.terminal',
        'calendar.monthTitle',
        'settings.pill.items.codex-session',
        'settings.github.authModes.token',
        'native.volume',
    ],
    es: [
        'format.hour',
        'format.seconds',
        'format.minutes',
        'format.hours',
        'format.hoursMinutes',
        'format.days',
        'format.daysHours',
        'format.weekdayLetters.6',
        'spotify.playlists',
        'spotify.kinds.playlist',
        'spotify.deviceTypes.TV',
        'spotify.deviceTypes.STB',
        'tabs.general',
        'pill.battery',
        'pill.weekSuffix',
        'general.terminal',
        'calendar.monthTitle',
        'settings.sections.general',
        'settings.pill.items.codex-session',
        'settings.github.authModes.token',
        'settings.agenda.googleCalendar',
    ],
};

const translations: Record<keyof typeof SAME_TEXT, Catalog> = {pt, es};

function leaves(value: unknown, path = ''): [string, string][] {
    if (typeof value === 'string') return [[path, value]];
    if (typeof value === 'function') return [[path, (value as (...parts: string[]) => string)('«1»', '«2»', '«3»', '«4»')]];
    return Object.entries(value as object).flatMap(([key, child]) => leaves(child, path === '' ? key : `${path}.${key}`));
}

describe('catalogs', () => {
    const english = new Map(leaves(en));

    for (const [code, catalog] of Object.entries(translations) as [keyof typeof SAME_TEXT, Catalog][]) {
        it(`has no text left in english in ${code}`, () => {
            const same = leaves(catalog)
                .filter(([path, text]) => english.get(path) === text)
                .map(([path]) => path);
            expect(same.sort()).toEqual([...PROPER_NAMES, ...SAME_TEXT[code]].sort());
        });

        it(`has no text missing or empty in ${code}`, () => {
            const translated = leaves(catalog);
            expect(translated.map(([path]) => path).sort()).toEqual([...english.keys()].sort());
            expect(translated.filter(([path, text]) => text.trim() === '' && english.get(path) !== '').map(([path]) => path)).toEqual([]);
        });
    }
});
