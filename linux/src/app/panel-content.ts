import Clutter from 'gi://Clutter';
import St from 'gi://St';
import {countByStatus} from '../features/claude/claude-sessions.js';
import {tabToOpen, visibleTabs} from '../settings/tabs.js';
import {TAB_IDS} from '../settings/schema-values.const.js';
import type {TabId} from '../settings/schema-values.types.js';
import type {FrodoSettings} from '../settings/frodo-settings.js';
import {Disposables} from '../shared/disposables.js';
import {revealScroll} from '../shared/geometry.js';
import {SPRING} from '../shared/spring.const.js';
import {column} from '../shared/ui/layout.js';
import {morphSize, settle, slideIn, slideOut} from '../shared/ui/motion.js';
import {HEIGHT_AXIS} from '../shared/ui/motion.const.js';
import type {TabTarget, TargetablePage} from '../shared/tab-target.types.js';
import type {Component} from '../shared/ui/lifecycle.types.js';
import {Header} from './header.js';
import {PowerMenu} from './power-menu.js';
import {SettingsPage} from '../tabs/settings/settings-page.js';
import type {SectionId} from '../tabs/settings/settings-page.types.js';
import {TabBar} from './tab-bar.js';
import {createTabPages} from './tab-pages.js';
import {IdleView} from '../pill/idle-view.js';
import {FADE_PX} from './panel-content.const.js';
import type {PanelView, PanelDependencies} from './panel-content.types.js';

export class PanelContent {
    readonly actor = column('frodo-panel-content');
    readonly #settings: FrodoSettings;
    readonly #tabBar: TabBar;
    readonly #header: Header;
    readonly #pages: ReadonlyMap<TabId, Component>;
    readonly #settingsPage: SettingsPage;
    readonly #preview: IdleView;
    readonly #stack = new St.Viewport({style_class: 'frodo-pages', layout_manager: new Clutter.BinLayout(), x_expand: true});
    readonly #scroll = new St.ScrollView({
        hscrollbar_policy: St.PolicyType.NEVER,
        vscrollbar_policy: St.PolicyType.EXTERNAL,
        x_expand: true,
        child: this.#stack,
    });
    readonly #disposables = new Disposables();
    readonly #panel: Clutter.Actor;
    #power: PowerMenu | null = null;
    #view: PanelView = {kind: 'tab', tab: TAB_IDS[0]};
    #lastTab: TabId = TAB_IDS[0];
    #nextTab: TabId | null = null;
    #nextTarget: TabTarget | null = null;

    constructor(dependencies: PanelDependencies) {
        const {island, claude, sessions, codex, gemini, settings, state, bridge, recording, github, spotify, soloist, media} = dependencies;
        this.#settings = settings;
        this.#panel = dependencies.panel;

        this.#tabBar = new TabBar();
        this.#header = new Header(
            this.#tabBar,
            {
                openSettings: () => {
                    if (this.#view.kind === 'settings') this.#leaveSettings();
                    else this.show({kind: 'settings'}, true);
                },
                openPower: source => {
                    this.#power ??= new PowerMenu(source, island);
                    this.#power.toggle();
                },
                collapse: () => {
                    island.close();
                },
            },
            recording,
        );
        this.#preview = new IdleView({settings, state, claude, codex, gemini, bridge, github, media, spotify, soloist});
        this.#settingsPage = new SettingsPage(settings, sessions, github, spotify, soloist, this.#preview.actor, {
            back: () => {
                this.#leaveSettings();
            },
            close: () => {
                island.close();
            },
            grabKeyboard: (focus, onEscape) => {
                island.grabKeyboard(focus, onEscape);
            },
            overlay: island.overlay,
            scroll: this.#scroll.vadjustment,
        });
        this.#disposables.add(
            island.on('opening', () => {
                const visible = visibleTabs(settings.hiddenTabs, settings.tabOrder);
                const tab = tabToOpen(this.#nextTab ?? visible[0] ?? TAB_IDS[0], visible);
                this.show({kind: 'tab', tab});
                const page = this.#pages.get(tab);
                if (this.#nextTarget && page && 'openPanel' in page) (page as Component & TargetablePage).openPanel(this.#nextTarget);
                this.#nextTab = null;
                this.#nextTarget = null;
            }),
        );
        this.#pages = createTabPages({
            ...dependencies,
            actions: {
                scrollToTop: () => {
                    this.#scrollToTop();
                },
                openSettings: section => {
                    this.show({kind: 'settings', section}, true);
                },
            },
        });
        for (const page of this.#pages.values()) this.#stack.add_child(page.actor);
        this.#stack.add_child(this.#settingsPage.actor);
        for (const page of this.#allActors())
            page.set({y_align: Clutter.ActorAlign.START, y_expand: true, request_mode: Clutter.RequestMode.HEIGHT_FOR_WIDTH});
        this.actor.clip_to_allocation = true;
        this.actor.add_child(this.#header.actor);
        this.actor.add_child(this.#scroll);

        this.#disposables.add(
            this.#tabBar.on('selected', tab => {
                this.show({kind: 'tab', tab}, true);
            }),
        );
        this.#disposables.add(
            settings.onChanged(['hidden-tabs', 'tab-order'], () => {
                this.#syncTabs();
            }),
        );
        this.#disposables.add(
            bridge.on('changed', () => {
                this.#tabBar.setBadge('notifications', bridge.count);
            }),
        );
        this.#tabBar.setBadge('notifications', bridge.count);
        const githubBadge = (): void => {
            this.#tabBar.setBadge('github', settings.githubBadge ? github.alertCount : 0);
        };
        this.#disposables.add(github.on('changed', githubBadge));
        this.#disposables.add(settings.onChanged('github-badge', githubBadge));
        githubBadge();
        const sessionsBadge = (): void => {
            this.#tabBar.setBadge('claude', countByStatus(sessions.sessions, Date.now()).waiting);
        };
        this.#disposables.add(sessions.on('changed', sessionsBadge));
        sessionsBadge();
        this.#syncTabs();

        const fade = new Clutter.Margin({bottom: FADE_PX});
        this.#disposables.signal(
            this.#scroll,
            this.#scroll.connect_after('style-changed', () => {
                this.#scroll.update_fade_effect(fade);
            }),
        );
        this.#disposables.signal(
            global.stage,
            global.stage.connect('notify::key-focus', () => {
                this.#revealFocus();
            }),
        );
    }

    get settingsOpen(): boolean {
        return this.#view.kind === 'settings';
    }

    showSettings(section: SectionId): void {
        this.show({kind: 'settings', section});
    }

    #revealFocus(): void {
        const focus = global.stage.key_focus;
        if (!focus || !this.#stack.contains(focus) || this.#settingsPage.pins(focus)) return;
        focus.get_allocation_box();
        const adjustment = this.#scroll.vadjustment;
        const start = focus.get_transformed_position()[1] - this.#scroll.get_transformed_position()[1] + adjustment.value;
        const top = this.#view.kind === 'settings' ? this.#settingsPage.pinnedHeight : 0;
        adjustment.value = revealScroll(adjustment.value, {start, end: start + focus.height}, adjustment.page_size, {top, bottom: FADE_PX});
    }

    show(view: PanelView, animate = false): void {
        const from = this.#actorOf(this.#view);
        const to = this.#actorOf(view);
        const direction = this.#order(view) > this.#order(this.#view) ? 1 : -1;
        this.#view = view;
        if (view.kind === 'settings' && view.section) this.#settingsPage.show(view.section);
        const tab = view.kind === 'tab' ? view.tab : null;
        if (tab) this.#lastTab = tab;
        if (animate && from !== to && this.actor.mapped) this.#slide(from, to, direction);
        else {
            this.#scroll.remove_transition('natural-height');
            this.#scroll.natural_height_set = false;
            for (const page of this.#allActors()) {
                settle(page);
                page.visible = page === to;
            }
        }
        this.#tabBar.select(tab, animate);
        this.#header.setSettingsActive(view.kind === 'settings');
        this.#scrollToTop();
    }

    #slide(from: Clutter.Actor, to: Clutter.Actor, direction: 1 | -1): void {
        for (const page of this.#allActors())
            if (page !== from && page !== to) {
                settle(page);
                page.hide();
            }
        settle(to);
        this.#scrollToTop();
        morphSize(
            this.#scroll,
            () => {
                from.hide();
                to.show();
            },
            SPRING,
            HEIGHT_AXIS,
            this.#panel,
        );
        from.show();
        slideOut(from, direction, () => {
            from.hide();
            settle(from);
        });
        slideIn(to, direction);
    }

    #actorOf(view: PanelView): Clutter.Actor {
        return view.kind === 'tab' ? (this.#pages.get(view.tab)?.actor ?? this.#settingsPage.actor) : this.#settingsPage.actor;
    }

    #order(view: PanelView): number {
        return view.kind === 'tab' ? this.#settings.tabOrder.indexOf(view.tab) : TAB_IDS.length;
    }

    #allActors(): Clutter.Actor[] {
        return [...[...this.#pages.values()].map(page => page.actor), this.#settingsPage.actor];
    }

    prewarm(): () => void {
        for (const page of this.#allActors()) page.show();
        return () => {
            this.show(this.#view);
        };
    }

    showOnNextOpen(tab: TabId, target?: TabTarget): void {
        this.#nextTab = tab;
        this.#nextTarget = target ?? null;
    }

    #scrollToTop(): void {
        this.#scroll.vadjustment.value = 0;
    }

    #leaveSettings(): void {
        this.show({kind: 'tab', tab: tabToOpen(this.#lastTab, visibleTabs(this.#settings.hiddenTabs, this.#settings.tabOrder))}, true);
    }

    #syncTabs(): void {
        const visible = visibleTabs(this.#settings.hiddenTabs, this.#settings.tabOrder);
        this.#tabBar.setVisible(visible);
        if (this.#view.kind === 'tab') this.show({kind: 'tab', tab: tabToOpen(this.#view.tab, visible)});
    }

    destroy(): void {
        this.#disposables.dispose();
        this.#power?.destroy();
        this.#tabBar.destroy();
        this.#header.destroy();
        this.#preview.destroy();
        this.#settingsPage.destroy();
        for (const page of this.#pages.values()) page.destroy();
        this.actor.destroy();
    }
}
