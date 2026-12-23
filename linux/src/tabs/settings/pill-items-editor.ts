import Clutter from 'gi://Clutter';
import type St from 'gi://St';
import type {ClosedItem} from '../../settings/schema-values.types.js';
import {Disposables} from '../../shared/disposables.js';
import {moveTo} from '../../shared/reorder.js';
import {iconButton, textButton} from '../../shared/ui/buttons.js';
import {frodoIcon} from '../../shared/ui/icons.js';
import {column, label, row, wrappedLabel} from '../../shared/ui/layout.js';
import type {Component} from '../../shared/ui/lifecycle.types.js';
import {keepFocus} from './keep-focus.js';
import {missingItems} from './pill-items.js';
import {ITEM_LABELS} from './pill-items.const.js';
import type {PillItemsEditorDependencies} from './pill-items-editor.types.js';
import {orderCells, ReorderableList} from './reorderable-list.js';
import {itemWrap} from './settings-rows.js';

export class PillItemsEditor implements Component {
    readonly actor = column('frodo-pill-editor');
    readonly available = column('frodo-pill-editor');
    readonly #deps: PillItemsEditorDependencies;
    readonly #disposables = new Disposables();
    readonly #order: ReorderableList<ClosedItem>;
    readonly #note = wrappedLabel(
        'No modo Mínimo a pílula mostra só o relógio. Escolha Compacto ou Rotativo para montar os itens.',
        'frodo-pill-note',
    );
    readonly #list = column('frodo-pill-editor');
    readonly #chips = itemWrap('frodo-pill-items');
    readonly #missing = itemWrap('frodo-pill-items');
    #removes: St.Button[] = [];
    #adds: St.Button[] = [];

    constructor(deps: PillItemsEditorDependencies) {
        this.#deps = deps;
        this.#order = this.#disposables.own(new ReorderableList<ClosedItem>(deps.overlay, 'x'));
        this.#list.add_child(label('Itens, da esquerda para a direita', 'frodo-settings-text'));
        this.#list.add_child(this.#chips.actor);
        this.#list.add_child(
            wrappedLabel('Arraste os itens para mudar a ordem. Pelo teclado, foque a alça e use ← →.', 'frodo-settings-subtitle'),
        );
        this.actor.add_child(this.#note);
        this.actor.add_child(this.#list);
        this.available.add_child(label('Adicionar', 'frodo-settings-text'));
        this.available.add_child(this.#missing.actor);
        this.#disposables.add(
            deps.settings.onChanged(['closed-mode', 'closed-items', 'disabled-ai'], () => {
                keepFocus(
                    () => [this.#removes, this.#adds],
                    () => {
                        this.#render();
                    },
                );
            }),
        );
        this.#render();
    }

    #render(): void {
        const settings = this.#deps.settings;
        const items = settings.closedItems;
        const missing = missingItems(items, settings.enabledProviders);
        const minimal = settings.closedMode === 'minimal';
        this.#note.visible = minimal;
        this.#list.visible = !minimal;
        this.available.visible = !minimal && missing.length > 0;
        this.#removes = [];
        this.#order.render({
            ids: items,
            handleName: item => `Reordenar ${ITEM_LABELS[item]}: arraste ou use as setas`,
            item: (item, index, handle) => {
                const chipBox = row('frodo-pill-item');
                chipBox.x_expand = false;
                for (const cell of orderCells(handle, index, ITEM_LABELS[item], 'frodo-pill-item-name')) chipBox.add_child(cell);
                const remove = iconButton(
                    frodoIcon('close'),
                    `Tirar ${ITEM_LABELS[item]} da pílula`,
                    () => {
                        settings.closedItems = items.filter(other => other !== item);
                    },
                    'ghost',
                    32,
                );
                remove.add_style_class_name('frodo-pill-item-remove');
                remove.y_align = Clutter.ActorAlign.CENTER;
                const removable = items.length > 1;
                remove.set({reactive: removable, can_focus: removable});
                if (removable) this.#removes.push(remove);
                chipBox.add_child(remove);
                return chipBox;
            },
            mount: chips => {
                this.#chips.setItems(chips);
                return actors => {
                    this.#chips.setItems(actors);
                };
            },
            onReorder: (item, to) => {
                settings.closedItems = moveTo(items, item, to);
            },
        });
        this.#adds = missing.map(item => {
            const button = textButton(
                ITEM_LABELS[item],
                () => {
                    settings.closedItems = [...items, item];
                },
                'ghost',
                frodoIcon('plus'),
            );
            button.add_style_class_name('frodo-pill-add');
            button.accessible_name = `Adicionar ${ITEM_LABELS[item]} à pílula`;
            return button;
        });
        this.#missing.setItems(this.#adds);
    }

    destroy(): void {
        this.#disposables.dispose();
        this.actor.destroy();
        this.available.destroy();
    }
}
