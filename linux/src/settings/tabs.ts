import {isOneOf} from './schema-values.js';
import {TAB_IDS} from './schema-values.const.js';
import type {TabId} from './schema-values.types.js';
import {t} from '../shared/i18n/i18n.js';

export function orderedTabs(order: readonly string[]): TabId[] {
    const known = [...new Set(order.filter((id): id is TabId => isOneOf(TAB_IDS, id)))];
    return [...known, ...TAB_IDS.filter(id => !known.includes(id))];
}

export function visibleTabs(hidden: readonly TabId[], order: readonly TabId[] = TAB_IDS): TabId[] {
    const shown = order.filter(id => !hidden.includes(id));
    return shown.length > 0 ? shown : [order[0] ?? TAB_IDS[0]];
}

export function tabToOpen(requested: TabId, visible: readonly TabId[]): TabId {
    return visible.includes(requested) ? requested : (visible[0] ?? TAB_IDS[0]);
}

export function tabLabel(id: TabId): string {
    return t.tabs[id];
}

export function tabBarLabel(id: TabId): string {
    if (id === 'workspaces') return t.tabs.workspacesShort;
    return id === 'mixer' ? t.tabs.mixerShort : t.tabs[id];
}
