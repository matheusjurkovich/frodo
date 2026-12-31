import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import {IslandManager} from './app/island-manager.js';
import {Localization} from './app/localization.js';
import {createServices} from './app/services.js';
import type {FrodoServices} from './app/services.types.js';
import {TopBarVisibility} from './app/top-bar-visibility.js';
import {FrodoSettings} from './settings/frodo-settings.js';
import {A11Y_INTERFACE_SCHEMA, INTERFACE_SCHEMA} from './shared/desktop-interface.const.js';
import {Disposables} from './shared/disposables.js';
import {Timer} from './shared/timer.js';
import {isScreenLocked, onSessionModeChanged, showOsd} from './shared/shell-internals.js';
import {frodoIcon, setIconsDirectory} from './shared/ui/icons.js';
import {setMotionSettings} from './shared/ui/motion-scale.js';
import {shownRequest} from './pill/shown-request.js';
import {TOGGLE_KEYBINDING, CLAUDE_KEYBINDING, ALLOW_KEYBINDING, DENY_KEYBINDING, PILL_MODE_KEYBINDING} from './extension.const.js';
import {t} from './shared/i18n/i18n.js';

export default class FrodoExtension extends Extension {
    #disposables: Disposables | null = null;

    override enable(): void {
        const disposables = new Disposables();
        this.#disposables = disposables;
        try {
            this.#start(disposables);
        } catch (error) {
            disposables.dispose();
            this.#disposables = null;
            throw error;
        }
    }

    override disable(): void {
        /* unlock-dialog is needed because GNOME Shell flushes the message tray queue on unlock, before extensions are
           enabled again, so notifications received while locked would all show up as banners. Only the services stay
           alive on the lock screen: the whole UI, keybindings included, is removed when the screen locks (#start). */
        this.#disposables?.dispose();
        this.#disposables = null;
    }

    #start(disposables: Disposables): void {
        setIconsDirectory(`${this.path}/icons`, GLib.build_filenamev([GLib.get_user_data_dir(), 'frodo', 'icons']));
        disposables.add(() => {
            setIconsDirectory(null);
        });
        setMotionSettings(new Gio.Settings({schema_id: A11Y_INTERFACE_SCHEMA}));
        disposables.add(() => {
            setMotionSettings(null);
        });

        const settings = new FrodoSettings(this.getSettings());
        let ui: Disposables | null = null;
        let rebuildUi: (() => void) | null = null;
        disposables.own(
            new Localization({
                settings,
                interfaceSettings: new Gio.Settings({schema_id: INTERFACE_SCHEMA}),
                systemNames: () => GLib.get_language_names(),
                changed: () => {
                    rebuildUi?.();
                },
            }),
        );
        const services = createServices(settings, disposables);
        let shellUiGone = false;
        const stopUi = (): void => {
            rebuildUi = null;
            ui?.dispose();
            ui = null;
        };
        const sync = (): void => {
            if (shellUiGone || isScreenLocked()) stopUi();
            else if (!ui) {
                ui = new Disposables();
                rebuildUi = this.#startUi(services, ui);
            }
        };
        disposables.add(onSessionModeChanged(sync));
        const {uiGroup} = Main.layoutManager;
        disposables.signal(
            uiGroup,
            uiGroup.connect('destroy', () => {
                shellUiGone = true;
                stopUi();
            }),
        );
        disposables.add(stopUi);
        sync();
    }

    #startUi(services: FrodoServices, disposables: Disposables): () => void {
        disposables.own(new TopBarVisibility(services.settings));
        const islands = disposables.own(new IslandManager(services));
        const rebuild = disposables.own(new Timer());

        const decideShown = (decision: 'allow' | 'deny'): void => {
            const request = shownRequest(services.feed.current, islands.peeking);
            if (request) services.sessions.decide(request, decision);
        };

        for (const [name, action] of [
            [
                TOGGLE_KEYBINDING,
                (): void => {
                    islands.toggle();
                },
            ],
            [
                CLAUDE_KEYBINDING,
                (): void => {
                    islands.show('claude');
                },
            ],
            [
                ALLOW_KEYBINDING,
                (): void => {
                    decideShown('allow');
                },
            ],
            [
                DENY_KEYBINDING,
                (): void => {
                    decideShown('deny');
                },
            ],
            [
                PILL_MODE_KEYBINDING,
                (): void => {
                    const settings = services.settings;
                    settings.alwaysShowPill = !settings.alwaysShowPill;
                    showOsd(frodoIcon('pill'), settings.alwaysShowPill ? t.pill.alwaysShown : t.pill.sliverWhenMaximized);
                },
            ],
        ] as const) {
            Main.wm.addKeybinding(
                name,
                services.settings.gsettings,
                Meta.KeyBindingFlags.NONE,
                Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW | Shell.ActionMode.POPUP,
                action,
            );
            disposables.add(() => {
                Main.wm.removeKeybinding(name);
            });
        }
        return () => {
            rebuild.once(0, () => {
                islands.rebuild();
            });
        };
    }
}
