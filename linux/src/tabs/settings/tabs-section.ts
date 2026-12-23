import type {FrodoSettings} from '../../settings/frodo-settings.js';
import {TAB_IDS} from '../../settings/schema-values.const.js';
import type {TabId} from '../../settings/schema-values.types.js';
import {visibleTabs} from '../../settings/tabs.js';
import {TAB_LABELS} from '../../settings/tabs.const.js';
import {Disposables} from '../../shared/disposables.js';
import {moveTo} from '../../shared/reorder.js';
import {card} from '../../shared/ui/card.js';
import {column, label, row, wrappedLabel} from '../../shared/ui/layout.js';
import {Switch} from '../../shared/ui/switch.js';
import {orderCells, ReorderableList} from './reorderable-list.js';
import {line} from './settings-rows.js';
import type {SettingsSection} from './settings-rows.types.js';
import type {TabsSectionDependencies} from './tabs-section.types.js';

export class TabsSection implements SettingsSection {
    readonly actor = column('frodo-settings-section');
    readonly #settings: FrodoSettings;
    readonly #disposables = new Disposables();
    readonly #list = card('frodo-settings-group-card');
    readonly #order: ReorderableList<TabId>;
    readonly #toggles = new Map<TabId, Switch>();

    constructor(deps: TabsSectionDependencies) {
        this.#settings = deps.settings;
        this.#order = this.#disposables.own(new ReorderableList<TabId>(deps.overlay, 'y'));
        const section = column('frodo-settings-group');
        section.add_child(label('Abas visíveis', 'frodo-settings-group-title'));
        section.add_child(this.#list);
        section.add_child(
            wrappedLabel(
                'Arraste para mudar a ordem das abas na ilha. Pelo teclado, foque a alça e use ↑ ↓. Com a aba IA escondida, o atalho dela abre a primeira aba visível.',
                'frodo-settings-hint',
            ),
        );
        this.actor.add_child(section);
        this.#disposables.add(
            deps.settings.onChanged('tab-order', () => {
                this.#render();
            }),
        );
        this.#disposables.add(
            deps.settings.onChanged('hidden-tabs', () => {
                this.#syncVisible();
            }),
        );
        this.#render();
    }

    #render(): void {
        const settings = this.#settings;
        const list = this.#list;
        this.#order.clear();
        list.destroy_all_children();
        this.#toggles.clear();
        const order = settings.tabOrder;
        this.#order.render({
            ids: order,
            handleName: id => `Reordenar a aba ${TAB_LABELS[id]}: arraste ou use as setas`,
            item: (id, index, handle) => {
                const toggle = this.#order.own(new Switch(`Mostrar a aba ${TAB_LABELS[id]}`));
                this.#toggles.set(id, toggle);
                toggle.on('toggled', checked => {
                    const visible = this.#visible();
                    if (checked === visible.includes(id)) return;
                    settings.hiddenTabs = TAB_IDS.filter(tab => (tab === id ? !checked : !visible.includes(tab)));
                });
                const title = row('frodo-tab-order-title');
                for (const cell of orderCells(handle, index, TAB_LABELS[id], 'frodo-settings-text')) title.add_child(cell);
                return line(title, null, toggle.actor);
            },
            mount: items => {
                for (const item of items) list.add_child(item);
                return actors => {
                    actors.forEach((actor, index) => {
                        if (actor.get_parent() !== list) list.insert_child_at_index(actor, index);
                        else list.set_child_at_index(actor, index);
                    });
                };
            },
            onReorder: (id, to) => {
                settings.tabOrder = moveTo(order, id, to);
            },
        });
        this.#syncVisible();
    }

    #visible(): TabId[] {
        return visibleTabs(this.#settings.hiddenTabs, this.#settings.tabOrder);
    }

    #syncVisible(): void {
        const visible = this.#visible();
        for (const [id, toggle] of this.#toggles) {
            toggle.checked = visible.includes(id);
            const locked = visible.length === 1 && toggle.checked;
            toggle.actor.set({reactive: !locked, can_focus: !locked});
        }
    }

    destroy(): void {
        this.#disposables.dispose();
        this.actor.destroy();
    }
}
