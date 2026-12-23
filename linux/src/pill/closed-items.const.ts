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
    'claude-session': {provider: 'claude', key: 'session', name: 'Claude', suffix: '', ringSuffix: ''},
    'claude-weekly': {provider: 'claude', key: 'weekly', name: 'Claude', suffix: ' · 7d', ringSuffix: ' · 7d'},
    'codex-session': {provider: 'codex', key: 'session', name: 'Codex', suffix: '', ringSuffix: ''},
    'codex-weekly': {provider: 'codex', key: 'weekly', name: 'Codex', suffix: ' · 7d', ringSuffix: ' · 7d'},
    'gemini-daily': {provider: 'gemini', key: 'daily', name: 'Gemini', suffix: ' hoje', ringSuffix: ' hoje'},
};

export const QUOTA_NAMES: Record<QuotaItem, string> = {
    'claude-session': 'Sessão do Claude',
    'claude-weekly': 'Semana do Claude',
    'codex-session': 'Sessão do Codex',
    'codex-weekly': 'Semana do Codex',
    'gemini-daily': 'Gemini',
};

export const QUOTA_PERIODS: Record<QuotaItem, string> = {
    'claude-session': 'de 5 h',
    'claude-weekly': 'da semana',
    'codex-session': 'de 5 h',
    'codex-weekly': 'da semana',
    'gemini-daily': 'de hoje',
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
