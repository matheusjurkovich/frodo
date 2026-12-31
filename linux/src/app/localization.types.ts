import type Gio from 'gi://Gio';
import type {FrodoSettings} from '../settings/frodo-settings.js';

export interface LocalizationDependencies {
    readonly settings: FrodoSettings;
    readonly interfaceSettings: Gio.Settings;
    readonly systemNames: () => readonly string[];
    readonly changed: () => void;
}
