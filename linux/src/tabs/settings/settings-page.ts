import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import St from 'gi://St';
import type {GitHubService} from '../../features/github/github-service.js';
import type {SpotifyService} from '../../features/spotify/spotify-service.js';
import type {SoloistService} from '../../features/spotify/soloist-service.js';
import type {ClaudeSessions} from '../../features/claude/claude-sessions-service.js';
import type {FrodoSettings} from '../../settings/frodo-settings.js';
import {Disposables} from '../../shared/disposables.js';
import {pinnedOffset} from '../../shared/geometry.js';
import {backHeader} from '../../shared/ui/card.js';
import {frodoIcon} from '../../shared/ui/icons.js';
import {contentButton} from '../../shared/ui/buttons.js';
import {column, label, row} from '../../shared/ui/layout.js';
import type {Component} from '../../shared/ui/lifecycle.types.js';
import {swap} from '../../shared/ui/motion.js';
import {AgendaSection} from './agenda-section.js';
import {GitHubSection} from './github-section.js';
import {SpotifySection} from './spotify-section.js';
import {AiSection} from './ai-section.js';
import {GeneralSection} from './general-section.js';
import {PillSection} from './pill-section.js';
import {ScreenSection} from './screen-section.js';
import type {SettingsSection} from './settings-rows.types.js';
import {TabsSection} from './tabs-section.js';
import {SECTIONS} from './settings-page.const.js';
import {INTERFACE_SCHEMA} from '../../shared/desktop-interface.const.js';
import type {SectionId, SettingsActions} from './settings-page.types.js';
import {t} from '../../shared/i18n/i18n.js';
import type {IslandHandle} from '../../shared/island-handle.types.js';

export class SettingsPage implements Component {
    readonly actor = column('frodo-section');
    readonly #interface = new Gio.Settings({schema_id: INTERFACE_SCHEMA});
    readonly #disposables = new Disposables();
    readonly #nav = new Map<SectionId, St.Button>();
    readonly #sections = new Map<SectionId, SettingsSection>();
    readonly #content = column('frodo-settings-content');
    readonly #builders: Record<SectionId, () => SettingsSection>;
    readonly #scroll: St.Adjustment;
    readonly #body = row('frodo-settings-body');
    #section: SectionId = 'general';

    constructor(
        island: IslandHandle,
        settings: FrodoSettings,
        sessions: ClaudeSessions,
        github: GitHubService,
        spotify: SpotifyService,
        soloist: SoloistService,
        preview: Clutter.Actor,
        actions: SettingsActions,
    ) {
        this.#scroll = actions.scroll;
        const grabKeyboard: SettingsActions['grabKeyboard'] = (focus, onEscape) => {
            actions.grabKeyboard(focus, onEscape);
        };
        const interfaceSettings = this.#interface;
        this.#builders = {
            general: () => new GeneralSection({island, settings, interfaceSettings, grabKeyboard}),
            screen: () => new ScreenSection({settings}),
            pill: () => new PillSection({settings, interfaceSettings, preview, overlay: actions.overlay}),
            tabs: () => new TabsSection({settings, overlay: actions.overlay}),
            ai: () => new AiSection({settings, sessions, grabKeyboard}),
            github: () => new GitHubSection({settings, github, grabKeyboard}),
            spotify: () => new SpotifySection({settings, spotify, soloist, grabKeyboard}),
            agenda: () => new AgendaSection({settings, close: actions.close}),
        };

        const header = backHeader(t.settings.title, actions.back);
        this.actor.add_child(header);
        const body = this.#body;
        const nav = column('frodo-settings-nav');
        nav.x_expand = false;
        nav.y_align = Clutter.ActorAlign.START;
        const content = this.#content;
        content.x_expand = true;
        for (const {id, icon} of SECTIONS) {
            const text = t.settings.sections[id];
            const item = row('frodo-settings-nav-content');
            item.add_child(new St.Icon({gicon: frodoIcon(icon), style_class: 'frodo-settings-nav-icon'}));
            item.add_child(label(text, 'frodo-settings-nav-label'));
            const button = contentButton(
                'frodo-settings-nav-item',
                item,
                () => {
                    this.show(id);
                },
                {accessible_name: text},
            );
            this.#nav.set(id, button);
            nav.add_child(button);
        }
        body.add_child(nav);
        body.add_child(content);
        this.actor.add_child(body);
        const pin = (): void => {
            const scrolled = actions.scroll.value;
            const lift = pinnedOffset(scrolled, 0, this.actor.height - header.y - header.height);
            header.translation_y = lift;
            nav.translation_y = pinnedOffset(scrolled, 0, body.height - nav.y - nav.height);
            if (lift > 0) body.set_clip(0, lift, body.width, Math.max(0, body.height - lift));
            else body.remove_clip();
        };
        this.#disposables.signal(actions.scroll, actions.scroll.connect('notify::value', pin));
        this.#disposables.signal(body, body.connect('notify::height', pin));

        this.show(this.#section);
    }

    show(id: SectionId): void {
        const order = (section: SectionId): number => SECTIONS.findIndex(entry => entry.id === section);
        const direction = order(id) > order(this.#section) ? 1 : -1;
        const changed = id !== this.#section;
        this.#section = id;
        for (const [other, button] of this.#nav) button.checked = other === id;
        if (!this.#sections.has(id)) {
            const section = this.#disposables.own(this.#builders[id]());
            this.#sections.set(id, section);
            section.actor.visible = false;
            this.#content.add_child(section.actor);
        }
        const apply = (): void => {
            for (const [other, section] of this.#sections) section.actor.visible = other === id;
        };
        if (!changed) {
            apply();
            return;
        }
        this.#scroll.value = 0;
        swap(this.#content, direction, apply, 'y');
    }

    focusLanguage(): void {
        const general = this.#sections.get('general');
        if (general instanceof GeneralSection) general.focusLanguage();
    }

    pins(actor: Clutter.Actor): boolean {
        return this.actor.contains(actor) && !this.#body.contains(actor);
    }

    get pinnedHeight(): number {
        return this.#body.allocation.y1;
    }

    destroy(): void {
        this.#disposables.dispose();
        this.actor.destroy();
    }
}
