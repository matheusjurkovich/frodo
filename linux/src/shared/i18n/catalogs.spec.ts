import type {Catalog} from './catalog.types.js';
import {de} from './de.js';
import {en} from './en.js';
import {es} from './es.js';
import {fr} from './fr.js';
import {ja} from './ja.js';
import {ko} from './ko.js';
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
    'settings.pill.items.ram',
    'settings.pill.items.github',
    'settings.github.authModes.gh',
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
        'settings.pill.items.bluetooth',
        'settings.pill.items.codex-session',
        'settings.github.authModes.token',
        'native.wifi',
        'native.wifiDevice',
        'native.bluetooth',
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
        'settings.pill.items.bluetooth',
        'settings.pill.items.codex-session',
        'settings.github.authModes.token',
        'settings.agenda.googleCalendar',
        'native.wifi',
        'native.wifiDevice',
        'native.bluetooth',
    ],
    ja: [
        'format.dayMonth',
        'spotify.deviceTypes.CastAudio',
        'tabs.claude',
        'settings.sections.ai',
        'settings.pill.items.bluetooth',
        'settings.ai.otherProfileExample',
        'native.wifi',
        'native.wifiDevice',
        'native.bluetooth',
    ],
    de: [
        'format.hour',
        'format.seconds',
        'format.weekdayLetters.0',
        'format.weekdayLetters.1',
        'format.weekdayLetters.5',
        'format.weekdayLetters.6',
        'format.monthsLong.3',
        'format.monthsLong.7',
        'format.monthsLong.8',
        'format.monthsLong.10',
        'meters.minute',
        'github.offline',
        'github.checks',
        'spotify.album',
        'spotify.kinds.playlist',
        'spotify.deviceTypes.Computer',
        'spotify.deviceTypes.Tablet',
        'spotify.deviceTypes.TV',
        'spotify.deviceTypes.AVR',
        'spotify.deviceTypes.CastAudio',
        'general.terminal',
        'calendar.monthTitle',
        'settings.sections.tabs',
        'settings.screen.position',
        'settings.pill.modes.minimal',
        'settings.pill.mediaModes.cover',
        'settings.pill.items.bluetooth',
        'settings.ai.hookIn',
        'settings.github.authModes.token',
        'settings.spotify.clientId',
        'native.bluetooth',
    ],
    fr: [
        'common.volume',
        'common.microphone',
        'format.hour',
        'format.seconds',
        'format.minutes',
        'format.hours',
        'format.hoursMinutes',
        'format.weekdayLetters.6',
        'meters.minute',
        'ai.stats.sessions',
        'ai.sessions',
        'spotify.album',
        'spotify.playlists',
        'spotify.kinds.album',
        'spotify.kinds.playlist',
        'spotify.deviceTypes.TV',
        'spotify.deviceTypes.CastAudio',
        'tabs.notifications',
        'tabs.mixerShort',
        'pill.battery',
        'general.terminal',
        'calendar.monthTitle',
        'settings.screen.position',
        'settings.pill.mode',
        'settings.pill.modes.minimal',
        'settings.pill.modes.compact',
        'settings.pill.items.date',
        'settings.pill.items.notifications',
        'settings.pill.items.bluetooth',
        'settings.pill.items.microphone',
        'settings.pill.items.claude-session',
        'settings.pill.items.codex-session',
        'native.wifi',
        'native.wifiDevice',
        'native.bluetooth',
        'native.performance',
        'native.volume',
        'native.microphone',
    ],
    ko: [
        'format.dayMonth',
        'spotify.deviceTypes.TV',
        'spotify.deviceTypes.CastAudio',
        'tabs.claude',
        'settings.sections.ai',
        'settings.ai.otherProfileExample',
        'settings.spotify.clientId',
        'native.wifi',
        'native.wifiDevice',
    ],
};

const translations: Record<keyof typeof SAME_TEXT, Catalog> = {pt, es, ja, de, fr, ko};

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
