import {percentLabel} from '../shared/format.js';
import {levelClass} from '../shared/level.js';
import type {Level} from '../shared/level.types.js';
import {shownMeterPercent} from '../shared/meter.js';
import {QUOTA_ITEMS} from './closed-items.const.js';
import {quotaItemShown} from './closed-items.js';
import type {QuotaItem} from './closed-items.types.js';
import type {QuotaSources, UsageReading} from './quota-reading.types.js';
import {t} from '../shared/i18n/i18n.js';

export function quotaReading(item: QuotaItem, sources: QuotaSources, now: number): UsageReading | null {
    const {provider, key} = QUOTA_ITEMS[item];
    if (!quotaItemShown(item, sources.providerEnabled)) return null;
    const meter = sources[provider].meters(now).find(candidate => candidate.key === key);
    if (!meter) return null;
    return {percent: shownMeterPercent(meter.percent, sources.showRemaining), level: meter.level, remaining: sources.showRemaining};
}

export function quotaAccessibleName(item: QuotaItem, {percent, level, remaining}: UsageReading): string {
    const sentence = remaining ? t.pill.quotaLeft : t.pill.quotaUsed;
    return `${sentence(t.pill.quotaNames[item], percentLabel(percent), t.pill.quotaPeriods[item])}${t.pill.quotaLevels[level]}`;
}

export function quotaValueClass(level: Level | null): string {
    return level === null ? 'frodo-dim' : `frodo-dim ${levelClass(level)}`;
}
