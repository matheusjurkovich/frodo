import {clamp} from './geometry.js';
import type {Level} from './level.types.js';
import {CRIT_PERCENT, WARN_PERCENT, DAY_MS, LEVEL_RANK} from './meter.const.js';
import type {QuotaReading, QuotaNotice} from './meter.types.js';
import {formatClock, percentLabel} from './format.js';
import {t} from './i18n/i18n.js';

export function meterLevel(percent: number): Level {
    if (percent >= CRIT_PERCENT) return 'crit';
    return percent >= WARN_PERCENT ? 'warn' : 'ok';
}

export function resetNote(resetsAt: number, nowMs: number): string {
    const left = resetsAt - nowMs;
    if (left <= 0) return t.meters.wasReset;
    if (left >= DAY_MS) {
        const at = new Date(resetsAt);
        return t.meters.resetsOn(t.format.weekdaysLong[at.getDay()] ?? '', formatClock(at));
    }
    const minutes = Math.max(1, Math.ceil(left / 60e3));
    const hours = Math.floor(minutes / 60);
    if (hours === 0) return t.meters.resetsIn(t.format.minutes(minutes));
    return t.meters.resetsIn(minutes % 60 === 0 ? t.format.hours(hours) : t.format.hoursMinutes(hours, String(minutes % 60)));
}

export function shownMeterPercent(percent: number, remaining: boolean): number {
    const used = Math.round(clamp(percent, 0, 100));
    return remaining ? 100 - used : used;
}

export function quotaNotices(
    previous: ReadonlyMap<string, Level>,
    readings: readonly QuotaReading[],
): {states: Map<string, Level>; notices: QuotaNotice[]} {
    const states = new Map<string, Level>();
    const notices: QuotaNotice[] = [];
    for (const {id, provider, name, window, percent, level: next} of readings) {
        const before = previous.get(id);
        if (before === undefined) {
            states.set(id, next);
        } else if (LEVEL_RANK[next] > LEVEL_RANK[before]) {
            const shown = percentLabel(percent);
            notices.push({provider, title: t.meters.quotaAt(shown), body: t.meters.quotaUsed(name, shown, window)});
            states.set(id, next);
        } else if (next === 'ok' && before !== 'ok') {
            notices.push({provider, title: t.meters.quotaRenewed, body: t.meters.quotaRenewedOf(name, window)});
            states.set(id, 'ok');
        } else {
            states.set(id, before);
        }
    }
    return {states, notices};
}
