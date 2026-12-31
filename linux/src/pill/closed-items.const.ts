import type {ClosedItem} from '../settings/schema-values.types.js';
import type {FrodoIconName} from '../shared/ui/icons.types.js';
import type {QuotaItem, QuotaSpec, TextItem} from './closed-items.types.js';

export const TEXT_ITEMS: readonly ClosedItem[] = [
    'battery',
    'ram',
    'claude-session',
    'claude-weekly',
    'codex-session',
    'codex-weekly',
    'gemini-daily',
];

export const QUOTA_ITEMS: Record<QuotaItem, QuotaSpec> = {
    'claude-session': {provider: 'claude', key: 'session', name: 'Claude'},
    'claude-weekly': {provider: 'claude', key: 'weekly', name: 'Claude'},
    'codex-session': {provider: 'codex', key: 'session', name: 'Codex'},
    'codex-weekly': {provider: 'codex', key: 'weekly', name: 'Codex'},
    'gemini-daily': {provider: 'gemini', key: 'daily', name: 'Gemini'},
};

export const TEXT_ITEM_ICONS: Record<TextItem, FrodoIconName | null> = {
    battery: null,
    ram: 'memory',
    'claude-session': null,
    'claude-weekly': null,
    'codex-session': null,
    'codex-weekly': null,
    'gemini-daily': null,
};
