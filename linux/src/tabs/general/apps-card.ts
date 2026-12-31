import Shell from 'gi://Shell';
import St from 'gi://St';
import type {BackgroundApps} from '../../features/system/background-apps-service.js';
import type {FrodoSettings} from '../../settings/frodo-settings.js';
import {Disposables} from '../../shared/disposables.js';
import {AppButton} from './app-button.js';
import {CollapsibleCard} from './collapsible-card.js';
import {emptyState} from '../../shared/ui/card.js';
import {dimLabel, grid, packGrid} from '../../shared/ui/layout.js';
import {whileMapped} from '../../shared/ui/lifecycle.js';
import type {Component} from '../../shared/ui/lifecycle.types.js';
import type {IslandHandle} from '../../shared/island-handle.types.js';
import {SPACING, COLUMNS, SUMMARY_LIMIT, SUMMARY_ICON_SIZE, BACKGROUND_SECONDS} from './apps-card.const.js';
import {Timer} from '../../shared/timer.js';
import type {AppButtonActions} from './app-button.types.js';
import {t} from '../../shared/i18n/i18n.js';

class AppGrid implements Component {
    readonly actor = grid(SPACING);
    readonly #actions: (app: Shell.App) => AppButtonActions;
    readonly #packing = new Disposables();
    readonly #buttons = new Map<Shell.App, AppButton>();
    #fillers: St.Widget[] = [];
    #shown: readonly Shell.App[] = [];

    constructor(actions: (app: Shell.App) => AppButtonActions) {
        this.#actions = actions;
    }

    show(apps: readonly Shell.App[]): void {
        this.actor.visible = apps.length > 0;
        if (this.#shown.length === apps.length && apps.every((app, index) => app === this.#shown[index])) return;
        this.#shown = apps;
        this.#packing.dispose();
        for (const [app, button] of this.#buttons) {
            if (apps.includes(app)) continue;
            button.destroy();
            this.#buttons.delete(app);
        }
        for (const app of apps) if (!this.#buttons.has(app)) this.#buttons.set(app, new AppButton(app, this.#actions(app)));
        for (const filler of this.#fillers) filler.destroy();
        this.#fillers = [];
        const cells: St.Widget[] = apps.flatMap(app => this.#buttons.get(app)?.actor ?? []);
        while (cells.length % COLUMNS !== 0) {
            const filler = new St.Widget({x_expand: true});
            this.#fillers.push(filler);
            cells.push(filler);
        }
        this.#packing.add(packGrid(this.actor, cells, COLUMNS));
    }

    clear(): void {
        this.#packing.dispose();
        for (const button of this.#buttons.values()) button.destroy();
        this.#buttons.clear();
        for (const filler of this.#fillers) filler.destroy();
        this.#fillers = [];
        this.#shown = [];
    }

    destroy(): void {
        this.clear();
        this.actor.destroy();
    }
}

export class AppsCard implements Component {
    readonly #island: IslandHandle;
    readonly #background: BackgroundApps;
    readonly #apps = Shell.AppSystem.get_default();
    readonly #card: CollapsibleCard;
    readonly #running: AppGrid;
    readonly #hidden: AppGrid;
    readonly #hiddenTitle = dimLabel(t.general.background);
    readonly #empty = emptyState(t.general.noPrograms);
    readonly #disposables = new Disposables();
    readonly #live = new Disposables();
    readonly #scan = this.#disposables.own(new Timer());

    constructor(island: IslandHandle, settings: FrodoSettings, background: BackgroundApps) {
        this.#island = island;
        this.#background = background;
        this.#card = new CollapsibleCard('apps', t.general.openPrograms, settings);
        const activate = (app: Shell.App) => (): void => {
            this.#island.close();
            app.activate();
        };
        this.#running = new AppGrid(app => ({
            activate: activate(app),
            close: () => {
                app.request_quit();
                return Promise.resolve();
            },
        }));
        this.#hidden = new AppGrid(app => ({activate: activate(app), close: () => background.quit(app)}));
        this.#hiddenTitle.add_style_class_name('frodo-apps-subtitle');
        for (const child of [this.#running.actor, this.#hiddenTitle, this.#hidden.actor, this.#empty]) this.#card.body.add_child(child);

        this.#disposables.add(
            whileMapped(
                this.#card.actor,
                () => {
                    const id = this.#apps.connect('app-state-changed', () => {
                        this.#render();
                    });
                    this.#live.add(() => {
                        this.#apps.disconnect(id);
                    });
                    this.#live.add(
                        background.on('changed', () => {
                            this.#render();
                        }),
                    );
                    this.#render();
                    background.refresh();
                    this.#scan.every(BACKGROUND_SECONDS, () => {
                        background.refresh();
                    });
                },
                () => {
                    this.#scan.stop();
                    this.#live.dispose();
                    this.#running.clear();
                    this.#hidden.clear();
                },
            ),
        );
    }

    get actor(): St.BoxLayout {
        return this.#card.actor;
    }

    #render(): void {
        const running = this.#apps.get_running();
        const hidden = this.#background.apps.filter(app => !running.includes(app));
        this.#running.show(running);
        this.#hidden.show(hidden);
        this.#hiddenTitle.visible = hidden.length > 0;
        const all = [...running, ...hidden];
        this.#empty.visible = all.length === 0;
        this.#card.setCount(all.length);
        this.#card.setSummary(all.length > 0 ? this.#summary(all) : null);
    }

    #summary(apps: readonly Shell.App[]): St.BoxLayout {
        const summary = new St.BoxLayout({style_class: 'frodo-apps-summary'});
        for (const app of apps.slice(0, SUMMARY_LIMIT)) summary.add_child(app.create_icon_texture(SUMMARY_ICON_SIZE));
        return summary;
    }

    destroy(): void {
        this.#disposables.dispose();
        this.#live.dispose();
        this.#running.destroy();
        this.#hidden.destroy();
        this.#card.destroy();
    }
}
