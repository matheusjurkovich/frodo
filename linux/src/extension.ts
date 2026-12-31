import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import {IslandManager} from './app/island-manager.js';
import {createServices} from './app/services.js';
import type {FrodoServices} from './app/services.types.js';
import {TopBarVisibility} from './app/top-bar-visibility.js';
import {Disposables} from './shared/disposables.js';
import {isScreenLocked, onSessionModeChanged, showOsd} from './shared/shell-internals.js';
import {frodoIcon, setIconsDirectory} from './shared/ui/icons.js';
import {shownRequest} from './pill/shown-request.js';
import {TOGGLE_KEYBINDING, CLAUDE_KEYBINDING, ALLOW_KEYBINDING, DENY_KEYBINDING, PILL_MODE_KEYBINDING} from './extension.const.js';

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

        const services = createServices(this.getSettings(), disposables);
        let ui: Disposables | null = null;
        let shellUiGone = false;
        const stopUi = (): void => {
            ui?.dispose();
            ui = null;
        };
        const sync = (): void => {
            if (shellUiGone || isScreenLocked()) stopUi();
            else if (!ui) {
                ui = new Disposables();
                this.#startUi(services, ui);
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

    #startUi(services: FrodoServices, disposables: Disposables): void {
        disposables.own(new TopBarVisibility(services.settings));
        const islands = disposables.own(new IslandManager(services));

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
                    showOsd(frodoIcon('pill'), settings.alwaysShowPill ? 'Pílula sempre à mostra' : 'Lingueta com janela maximizada');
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
    }
}
