import type Gio from 'gi://Gio';
import {createSettings, shellSettings} from '../../tests/fixtures.js';
import type {FrodoSettings} from '../settings/frodo-settings.js';
import {CLOCK_FORMAT_KEY, INTERFACE_SCHEMA} from '../shared/desktop-interface.const.js';
import {formatClock} from '../shared/format.js';
import {language, setLanguage} from '../shared/i18n/i18n.js';
import {Localization} from './localization.js';

describe('Localization', () => {
    const afternoon = new Date(2026, 0, 1, 15, 42);
    let localization: Localization | null = null;

    interface Created {
        readonly settings: FrodoSettings;
        readonly interfaceSettings: Gio.Settings;
        readonly changed: jasmine.Spy;
        readonly created: Localization;
    }

    function create(names: readonly string[], format: '12h' | '24h'): Created {
        const settings = createSettings();
        const interfaceSettings = shellSettings(INTERFACE_SCHEMA);
        interfaceSettings.set_string(CLOCK_FORMAT_KEY, format);
        const changed = jasmine.createSpy('changed');
        const created = new Localization({settings, interfaceSettings, systemNames: () => names, changed});
        localization = created;
        return {settings, interfaceSettings, changed, created};
    }

    afterEach(() => {
        localization?.destroy();
        localization = null;
        create(['pt_BR', 'pt'], '24h').created.destroy();
        setLanguage('pt');
    });

    it('applies the language and clock of the computer before anything is built', () => {
        const {changed} = create(['es_ES', 'es'], '12h');
        expect(language()).toBe('es');
        expect(formatClock(afternoon)).toBe('3:42 p. m.');
        expect(changed).not.toHaveBeenCalled();
    });

    it('warns once when the choice changes the language', () => {
        const {settings, changed} = create(['pt_BR', 'pt'], '24h');
        settings.language = 'en';
        expect(language()).toBe('en');
        expect(changed).toHaveBeenCalledTimes(1);
        settings.language = 'auto';
        expect(language()).toBe('pt');
    });

    it('stays quiet when auto and the choice mean the same language', () => {
        const {settings, changed} = create(['pt_BR', 'pt'], '24h');
        settings.language = 'pt';
        expect(changed).not.toHaveBeenCalled();
    });

    it('warns when gnome changes the clock format and stops after destroy', () => {
        const {created, interfaceSettings, changed} = create(['pt_BR', 'pt'], '24h');
        interfaceSettings.set_string(CLOCK_FORMAT_KEY, '12h');
        expect(formatClock(afternoon)).toBe('3:42 PM');
        expect(changed).toHaveBeenCalledTimes(1);
        created.destroy();
        interfaceSettings.set_string(CLOCK_FORMAT_KEY, '24h');
        expect(changed).toHaveBeenCalledTimes(1);
    });
});
