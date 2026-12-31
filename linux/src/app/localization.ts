import {CLOCK_FORMAT_KEY} from '../shared/desktop-interface.const.js';
import {Disposables} from '../shared/disposables.js';
import {setHour12} from '../shared/format.js';
import {setLanguage} from '../shared/i18n/i18n.js';
import {resolveLanguage} from '../shared/i18n/language.js';
import type {LocalizationDependencies} from './localization.types.js';

export class Localization {
    readonly #dependencies: LocalizationDependencies;
    readonly #disposables = new Disposables();
    #applied = '';

    constructor(dependencies: LocalizationDependencies) {
        this.#dependencies = dependencies;
        const {settings, interfaceSettings, changed} = dependencies;
        this.#apply();
        const sync = (): void => {
            if (this.#apply()) changed();
        };
        this.#disposables.add(settings.onChanged('language', sync));
        this.#disposables.signal(interfaceSettings, interfaceSettings.connect(`changed::${CLOCK_FORMAT_KEY}`, sync));
    }

    #apply(): boolean {
        const {settings, interfaceSettings, systemNames} = this.#dependencies;
        const language = resolveLanguage(settings.language, systemNames());
        const format = interfaceSettings.get_string(CLOCK_FORMAT_KEY);
        const next = `${language} ${format}`;
        if (next === this.#applied) return false;
        this.#applied = next;
        setLanguage(language);
        setHour12(format === '12h');
        return true;
    }

    destroy(): void {
        this.#disposables.dispose();
    }
}
