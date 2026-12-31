import Clutter from 'gi://Clutter';
import type St from 'gi://St';
import {accelerator, claimShortcut, shortcutLabel} from '../../settings/shortcut.js';
import {Disposables} from '../../shared/disposables.js';
import {Timer} from '../../shared/timer.js';
import {textButton} from '../../shared/ui/buttons.js';
import {column, label} from '../../shared/ui/layout.js';
import {Bindings, group, line} from './settings-rows.js';
import {SHOW_SECONDS_KEY} from '../../shared/desktop-interface.const.js';
import type {SettingsSection} from './settings-rows.types.js';
import {MODIFIER_KEYS, NOTICE_MS} from './general-section.const.js';
import type {GeneralSectionDependencies, ShortcutKey} from './general-section.types.js';
import {t} from '../../shared/i18n/i18n.js';
import {LanguagePicker} from './language-picker.js';

function showKbd(kbd: St.Label, keys: string, phrase: string): void {
    kbd.text = keys || phrase;
    if (keys) kbd.add_style_class_name('frodo-mono');
    else kbd.remove_style_class_name('frodo-mono');
}

export class GeneralSection implements SettingsSection {
    readonly actor = column('frodo-settings-section');
    readonly #deps: GeneralSectionDependencies;
    readonly #disposables = new Disposables();
    readonly #bindings: Bindings;
    readonly #language: LanguagePicker;
    readonly #notice = this.#disposables.own(new Timer());
    readonly #kbds = new Map<ShortcutKey, St.Label>();
    #capture: {readonly button: St.Button; readonly ids: readonly number[]} | null = null;

    constructor(deps: GeneralSectionDependencies) {
        this.#deps = deps;
        this.#bindings = new Bindings(this.#disposables, deps.settings);
        this.#language = this.#disposables.own(new LanguagePicker(deps.island, deps.settings));
        this.actor.add_child(
            group(t.settings.general.language, [
                line(t.settings.general.frodoLanguage, t.settings.general.languageHint, this.#language.actor),
            ]),
        );
        this.actor.add_child(this.#behavior());
        this.actor.add_child(this.#shortcuts());
        this.#disposables.add(() => {
            this.#stopCapture();
        });
        this.#disposables.signal(
            this.actor,
            this.actor.connect('notify::mapped', () => {
                if (!this.actor.mapped) this.#cancelCapture();
            }),
        );
    }

    focusLanguage(): void {
        this.#language.actor.grab_key_focus();
    }

    #behavior(): St.BoxLayout {
        const bindings = this.#bindings;
        return group(t.settings.general.behavior, [
            bindings.toggleLine(t.settings.general.openOnHover, t.settings.general.openOnHoverHint, 'openOnHover'),
            bindings.toggleLine(t.settings.general.autoClose, t.settings.general.autoCloseHint, 'autoClose'),
            bindings.toggleLine(t.settings.general.showSeconds, null, {settings: this.#deps.interfaceSettings, key: SHOW_SECONDS_KEY}),
        ]);
    }

    #shortcuts(): St.BoxLayout {
        return group(
            t.settings.general.shortcuts,
            [
                this.#shortcutRow(t.settings.general.toggleIsland, 'toggle-shortcut'),
                this.#shortcutRow(t.settings.general.openAi, 'claude-shortcut'),
                this.#shortcutRow(t.settings.general.allowRequest, 'allow-shortcut'),
                this.#shortcutRow(t.settings.general.denyRequest, 'deny-shortcut'),
                this.#shortcutRow(t.settings.general.togglePillMode, 'pill-mode-shortcut'),
            ],
            t.settings.general.shortcutsHint,
        );
    }

    #shortcutRow(text: string, key: ShortcutKey): St.BoxLayout {
        const kbd = label('', 'frodo-kbd');
        const change = textButton(t.settings.general.change, () => {
            this.#startCapture(change, kbd, key);
        });
        change.accessible_name = t.settings.general.changeShortcut(text);
        this.#kbds.set(key, kbd);
        this.#bindings.add(() => {
            this.#showShortcut(key);
        }, [key]);
        return line(text, null, kbd, change);
    }

    #shortcut(key: ShortcutKey): string {
        const settings = this.#deps.settings;
        if (key === 'toggle-shortcut') return settings.toggleShortcut;
        if (key === 'claude-shortcut') return settings.claudeShortcut;
        if (key === 'allow-shortcut') return settings.allowShortcut;
        return key === 'deny-shortcut' ? settings.denyShortcut : settings.pillModeShortcut;
    }

    #setShortcut(key: ShortcutKey, shortcut: string): void {
        const settings = this.#deps.settings;
        if (key === 'toggle-shortcut') settings.toggleShortcut = shortcut;
        else if (key === 'claude-shortcut') settings.claudeShortcut = shortcut;
        else if (key === 'allow-shortcut') settings.allowShortcut = shortcut;
        else if (key === 'deny-shortcut') settings.denyShortcut = shortcut;
        else settings.pillModeShortcut = shortcut;
    }

    #showShortcut(key: ShortcutKey): void {
        const kbd = this.#kbds.get(key);
        if (kbd) showKbd(kbd, shortcutLabel(this.#shortcut(key)), t.settings.general.noShortcut);
    }

    #syncShortcuts(): void {
        for (const key of this.#kbds.keys()) this.#showShortcut(key);
    }

    #startCapture(button: St.Button, kbd: St.Label, key: ShortcutKey): void {
        this.#cancelCapture();
        this.#notice.stop();
        showKbd(kbd, '', t.settings.general.pressShortcut);
        this.#deps.grabKeyboard(button, () => {
            if (!this.#capture) return false;
            this.#cancelCapture();
            return true;
        });
        const id = button.connect('key-press-event', (_actor, event) => {
            const symbol = event.get_key_symbol();
            if (MODIFIER_KEYS.includes(symbol)) return Clutter.EVENT_STOP;
            this.#stopCapture();
            const state = event.get_state();
            const shortcut = accelerator(Clutter.keyval_name(symbol) ?? '', {
                super: (state & (Clutter.ModifierType.SUPER_MASK | Clutter.ModifierType.MOD4_MASK)) !== 0,
                control: (state & Clutter.ModifierType.CONTROL_MASK) !== 0,
                alt: (state & Clutter.ModifierType.MOD1_MASK) !== 0,
                shift: (state & Clutter.ModifierType.SHIFT_MASK) !== 0,
            });
            const others = [...this.#kbds.keys()].filter(other => other !== key).map(other => this.#shortcut(other));
            const claim = shortcut === null ? 'unchanged' : claimShortcut(shortcut, this.#shortcut(key), others);
            if (claim === 'free' && shortcut !== null) {
                this.#setShortcut(key, shortcut);
            } else {
                this.#syncShortcuts();
                if (claim === 'taken') this.#warn(kbd);
            }
            return Clutter.EVENT_STOP;
        });
        const focusOut = button.connect('key-focus-out', () => {
            this.#cancelCapture();
        });
        this.#capture = {button, ids: [id, focusOut]};
    }

    #warn(kbd: St.Label): void {
        showKbd(kbd, '', t.settings.general.shortcutTaken);
        this.#notice.once(NOTICE_MS, () => {
            this.#syncShortcuts();
        });
    }

    #cancelCapture(): void {
        if (!this.#capture) return;
        this.#stopCapture();
        this.#syncShortcuts();
    }

    #stopCapture(): void {
        if (!this.#capture) return;
        for (const id of this.#capture.ids) this.#capture.button.disconnect(id);
        this.#capture = null;
    }

    destroy(): void {
        this.#disposables.dispose();
        this.actor.destroy();
    }
}
