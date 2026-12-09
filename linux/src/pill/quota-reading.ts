import {shownPercent} from '../features/claude/claude-usage.js';
import {percentLabel} from '../shared/format.js';
import {shownMeterPercent} from '../shared/meter.js';
import {QUOTA_ITEMS, QUOTA_NAMES, QUOTA_PERIODS} from './closed-items.const.js';
import type {QuotaItem} from './closed-items.types.js';
import type {QuotaSources, UsageReading} from './quota-reading.types.js';

export function quotaReading(item: QuotaItem, sources: QuotaSources, now: number): UsageReading | null {
    const {provider, key} = QUOTA_ITEMS[item];
    const claude = provider === 'claude';
    if (!claude && !sources.providerEnabled(provider)) return null;
    const meter = sources[provider].meters(now).find(candidate => candidate.key === key);
    if (!meter) return null;
    const percent = claude ? shownPercent(meter.percent, sources.showRemaining) : shownMeterPercent(meter.percent, sources.showRemaining);
    return {percent, level: meter.level};
}

export function quotaAccessibleName(item: QuotaItem, percent: number): string {
    return `${QUOTA_NAMES[item]}: ${percentLabel(percent)} da cota ${QUOTA_PERIODS[item]} usada`;
}
