import type Clutter from 'gi://Clutter';
import type Gio from 'gi://Gio';
import type {FrodoSettings} from '../../settings/frodo-settings.js';
import type {IslandHandle} from '../../shared/island-handle.types.js';

export type ShortcutKey = 'toggle-shortcut' | 'claude-shortcut' | 'allow-shortcut' | 'deny-shortcut' | 'pill-mode-shortcut';

export interface GeneralSectionDependencies {
    readonly island: IslandHandle;
    readonly settings: FrodoSettings;
    readonly interfaceSettings: Gio.Settings;
    readonly grabKeyboard: (focus: Clutter.Actor, onEscape?: () => boolean) => void;
}
