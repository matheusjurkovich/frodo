import {isObject, text} from '../../shared/json.js';
import {formatMoney} from '../../shared/format.js';
import {t} from '../../shared/i18n/i18n.js';
import type {Level} from '../../shared/level.types.js';
import {resetNote, shownMeterPercent} from '../../shared/meter.js';
import type {Meter} from '../../shared/meter.types.js';
import {
    KNOWN_MODEL,
    FIVE_HOUR_SECONDS,
    SEVEN_DAY_SECONDS,
    GROUP_SECONDS,
    ROLE_ORDER,
    TIER_ICONS,
    LEVEL_RANK,
    LOCKOUT_CRIT_FRACTION,
    DISPLAY_WARN_UTILIZATION,
    CRIT_UTILIZATION,
    WARN_UTILIZATION,
    PROJECTION_WARN_UTILIZATION,
    MIN_ELAPSED_FRACTION,
} from './claude-usage.const.js';
import type {Json, WindowRole, UsageWindow, Spend, TierIcon, LevelInput, AccountSummary} from './claude-usage.types.js';
import type {Message} from '../../shared/i18n/catalog.types.js';

function field(value: unknown, ...path: string[]): unknown {
    let current = value;
    for (const key of path) current = isObject(current) ? current[key] : undefined;
    return current;
}

function finite(value: unknown): number | null {
    if (value === null || value === undefined || value === '') return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
}

function humanize(token: string): string {
    return token
        .split(/[_\s]+/)
        .filter(Boolean)
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

export function apiSeverityLevel(severity: unknown): Level {
    if (severity === 'critical') return 'crit';
    if (severity === 'warning') return 'warn';
    return 'ok';
}

export function modelLabel(name: string): string {
    return KNOWN_MODEL[name] ?? humanize(name);
}

function limitRole(entry: Json): WindowRole {
    const {kind, group} = entry;
    if (kind === 'session' || group === 'session') return 'session';
    if (kind === 'weekly_all') return 'weekly';
    if (kind === 'weekly_scoped') return 'scoped';
    if (group === 'weekly') return 'weekly';
    return 'other';
}

function limitLabel(entry: Json): string {
    const model = text(field(entry, 'scope', 'model', 'display_name'));
    const surface = text(field(entry, 'scope', 'surface'));
    let base: string;
    switch (entry.kind) {
        case 'session':
            base = t.meters.window(t.format.hours(5));
            break;
        case 'weekly_all':
            base = t.meters.week;
            break;
        case 'weekly_scoped':
            base = model ? t.meters.weekOf(model) : t.meters.weekByModel;
            break;
        default:
            base = humanize(text(entry.kind) ?? text(entry.group) ?? t.meters.otherWindow);
            if (model) base += ` ${model}`;
    }
    return surface ? `${base} · ${humanize(surface)}` : base;
}

function limitKey(entry: Json): string {
    const parts = ['limit', text(entry.kind) ?? '?', text(entry.group) ?? '?'];
    const model = text(field(entry, 'scope', 'model', 'display_name')) ?? text(field(entry, 'scope', 'model', 'id'));
    const surface = text(field(entry, 'scope', 'surface'));
    if (model) parts.push(model);
    if (surface) parts.push(surface);
    return parts.join(':');
}

function fromLimit(entry: Json, utilization: number): UsageWindow {
    const role = limitRole(entry);
    const group = text(entry.group);
    const fallback = role === 'session' ? FIVE_HOUR_SECONDS : role === 'other' ? null : SEVEN_DAY_SECONDS;
    return {
        key: limitKey(entry),
        get label() {
            return limitLabel(entry);
        },
        role,
        utilization,
        resetsAt: text(entry.resets_at),
        totalSeconds: (group ? GROUP_SECONDS[group] : undefined) ?? fallback,
        apiLevel: apiSeverityLevel(entry.severity),
        isActive: entry.is_active === true,
    };
}

function legacyWindow(key: string, label: Message, role: WindowRole, window: unknown, totalSeconds: number): UsageWindow | null {
    const utilization = finite(field(window, 'utilization'));
    if (utilization === null) return null;
    return {
        key: `legacy:${key}`,
        get label() {
            return label();
        },
        role,
        utilization,
        resetsAt: text(field(window, 'resets_at')),
        totalSeconds,
        apiLevel: 'ok',
        isActive: false,
    };
}

export function normalizeWindows(usage: unknown): UsageWindow[] {
    if (!isObject(usage)) return [];
    const limits = usage.limits;
    if (Array.isArray(limits)) {
        const windows: UsageWindow[] = [];
        for (const entry of limits) {
            const utilization = isObject(entry) ? finite(entry.percent) : null;
            if (isObject(entry) && utilization !== null) windows.push(fromLimit(entry, utilization));
        }
        if (windows.length > 0) return windows.sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role]);
    }
    const windows = [
        legacyWindow('five_hour', () => t.meters.window(t.format.hours(5)), 'session', usage.five_hour, FIVE_HOUR_SECONDS),
        legacyWindow('seven_day', () => t.meters.week, 'weekly', usage.seven_day, SEVEN_DAY_SECONDS),
        ...Object.keys(usage)
            .map(key => [key, /^seven_day_(.+)$/.exec(key)?.[1]] as const)
            .filter((pair): pair is readonly [string, string] => pair[1] !== undefined)
            .map(([key, model]) => legacyWindow(key, () => t.meters.weekOf(modelLabel(model)), 'scoped', usage[key], SEVEN_DAY_SECONDS)),
    ];
    return windows.filter((window): window is UsageWindow => window !== null);
}

function formatAmount(amount: number, exponent: number, currency: string | null): string {
    return formatMoney(amount / 10 ** exponent, exponent, currency);
}

function formatMinor(money: unknown): Message | null {
    const amount = finite(field(money, 'amount_minor'));
    if (amount === null) return null;
    const exponent = finite(field(money, 'exponent')) ?? 2;
    return () => formatAmount(amount, exponent, text(field(money, 'currency')));
}

function spendOf(used: Message | null, limit: Message | null, percent: number | null, level: Level): Spend {
    return {
        get used() {
            return used?.() ?? null;
        },
        get limit() {
            return limit?.() ?? null;
        },
        percent,
        level,
    };
}

export function normalizeSpend(usage: unknown): Spend | null {
    const spend = field(usage, 'spend');
    if (field(spend, 'enabled') === true) {
        const used = formatMinor(field(spend, 'used'));
        const limit =
            formatMinor(field(spend, 'limit')) ?? formatMinor(field(spend, 'cap', 'money')) ?? formatMinor(field(spend, 'cap', 'credits'));
        if (used || limit) return spendOf(used, limit, finite(field(spend, 'percent')), apiSeverityLevel(field(spend, 'severity')));
    }

    const extra = field(usage, 'extra_usage');
    if (field(extra, 'is_enabled') !== true) return null;
    const places = finite(field(extra, 'decimal_places')) ?? 2;
    const currency = text(field(extra, 'currency'));
    const money = (value: number | null): Message | null => (value === null ? null : () => formatAmount(value, places, currency));
    const used = money(finite(field(extra, 'used_credits')));
    const monthlyLimit = finite(field(extra, 'monthly_limit'));
    const limit = monthlyLimit !== null && monthlyLimit > 0 ? money(monthlyLimit) : null;
    if (!used && !limit) return null;
    const utilization = finite(field(extra, 'utilization'));
    return spendOf(used ?? money(0), limit, utilization === null ? null : Math.round(utilization), 'ok');
}

function resetMs(resetsAt: string | null): number | null {
    const time = resetsAt ? Date.parse(resetsAt) : NaN;
    return Number.isNaN(time) ? null : time;
}

export function pacePercent(resetsAt: string | null, totalSeconds: number | null, now: number): number | null {
    const reset = resetMs(resetsAt);
    if (reset === null || !totalSeconds || totalSeconds <= 0) return null;
    const remaining = (reset - now) / 1000;
    if (remaining <= 0) return null;
    return Math.max(0, (1 - remaining / totalSeconds) * 100);
}

export function shownPace(pace: number | null, remaining: boolean): number | null {
    return pace === null || !remaining ? pace : 100 - pace;
}

export function tierLabel(plan: string | null, rateLimitTier: string | null): string {
    const base =
        (plan ?? '')
            .replace(/^claude[_-]/i, '')
            .replace(/[_-]+/g, ' ')
            .trim()
            .toUpperCase() || 'CLAUDE';
    const multiplier = /(\d+)x/.exec(rateLimitTier ?? '')?.[1];
    return multiplier ? `${base} ${multiplier}x` : base;
}

export function tierIcon(label: string): TierIcon | null {
    const first = label.trim().toLowerCase().split(/\s+/)[0] ?? '';
    return TIER_ICONS.find(tier => tier === first) ?? null;
}

function utilizationLevel(utilization: number): Level {
    if (utilization >= CRIT_UTILIZATION) return 'crit';
    if (utilization >= WARN_UTILIZATION) return 'warn';
    return 'ok';
}

function maxLevel(a: Level, b: Level): Level {
    return LEVEL_RANK[a] >= LEVEL_RANK[b] ? a : b;
}

function elapsedSeconds({resetsAt, totalSeconds}: LevelInput, now: number): {elapsed: number; remaining: number; total: number} | null {
    const reset = resetMs(resetsAt);
    if (reset === null || !totalSeconds) return null;
    const remaining = (reset - now) / 1000;
    if (remaining <= 0) return null;
    const elapsed = totalSeconds - remaining;
    if (elapsed <= 0 || elapsed / totalSeconds < MIN_ELAPSED_FRACTION) return null;
    return {elapsed, remaining, total: totalSeconds};
}

function projectedUtilization(window: LevelInput, now: number): number {
    const span = elapsedSeconds(window, now);
    return span ? Math.max(window.utilization, (window.utilization * span.total) / span.elapsed) : window.utilization;
}

function exhaustSeconds(window: LevelInput, now: number): number | null {
    const span = elapsedSeconds(window, now);
    if (!span || window.utilization <= 0) return null;
    const toExhaust = (span.elapsed * (100 - window.utilization)) / window.utilization;
    return toExhaust > 0 && toExhaust < span.remaining ? toExhaust : null;
}

function lockoutSeconds(window: LevelInput, now: number): number | null {
    const exhaust = exhaustSeconds(window, now);
    const span = elapsedSeconds(window, now);
    return exhaust === null || !span ? null : Math.max(0, span.remaining - exhaust);
}

export function effectiveLevel(window: LevelInput, now: number): Level {
    let level = utilizationLevel(window.utilization);
    const lockout = lockoutSeconds(window, now);
    if (lockout !== null && window.totalSeconds) {
        level = maxLevel(level, lockout >= window.totalSeconds * LOCKOUT_CRIT_FRACTION ? 'crit' : 'warn');
    } else if (projectedUtilization(window, now) >= PROJECTION_WARN_UTILIZATION) {
        level = maxLevel(level, 'warn');
    }
    return maxLevel(level, window.apiLevel);
}

export function displayLevel(window: LevelInput, now: number): Level {
    if (effectiveLevel(window, now) === 'crit') return 'crit';
    return window.utilization >= DISPLAY_WARN_UTILIZATION || window.apiLevel === 'warn' ? 'warn' : 'ok';
}

export function humanDuration(seconds: number): string {
    const total = Math.max(0, Math.floor(seconds));
    if (total < 60) return t.format.seconds(total);
    const minutes = Math.round(total / 60);
    if (minutes < 60) return t.format.minutes(minutes);
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return t.format.hoursMinutes(hours, String(minutes % 60));
    return t.format.daysHours(Math.floor(hours / 24), hours % 24);
}

export function projectionNote(window: LevelInput, remaining: boolean, now: number): string {
    const lockout = lockoutSeconds(window, now);
    if (lockout !== null && window.totalSeconds) {
        if (lockout >= window.totalSeconds * LOCKOUT_CRIT_FRACTION)
            return t.meters.fastPace(humanDuration(exhaustSeconds(window, now) ?? 0));
        return t.meters.runsOutJustBefore;
    }
    const projected = projectedUtilization(window, now);
    if (projected < PROJECTION_WARN_UTILIZATION || Math.round(projected) <= Math.round(window.utilization)) return '';
    return remaining ? t.meters.trendLeft(shownMeterPercent(projected, true)) : t.meters.trendUsed(Math.round(projected));
}

export function windowResetNote(resetsAt: string | null, now: number): string {
    const reset = resetMs(resetsAt);
    return reset === null ? '' : resetNote(reset, now);
}

export function accountSummary(profile: unknown): AccountSummary | null {
    const account = field(profile, 'account');
    if (!isObject(account)) return null;
    const who = text(account.display_name) ?? text(account.full_name);
    const application = text(field(profile, 'application', 'name')) ?? 'Claude';
    const active = field(profile, 'organization', 'subscription_status') === 'active';
    const status = (): string => (active ? `${application} · ${t.ai.active}` : application);
    const plan =
        text(field(profile, 'organization', 'organization_type')) ??
        (account.has_claude_max === true ? 'max' : account.has_claude_pro === true ? 'pro' : null);
    return {
        who,
        plan,
        rateLimitTier: text(field(profile, 'organization', 'rate_limit_tier')),
        get subtitle() {
            return who ? `${who} · ${status()}` : status();
        },
    };
}

export function claudeErrorMessage(status: number | null, apiMessage: string | null): string {
    switch (status) {
        case null:
            return t.ai.errors.unreachable;
        case 401:
            return t.ai.errors.sessionExpired;
        case 403:
            return apiMessage ?? t.ai.errors.noSubscription;
        case 429:
            return t.ai.errors.rateLimited;
        default:
            return t.ai.errors.http(status);
    }
}

export function claudeMeters(windows: readonly UsageWindow[], now: number): Meter[] {
    return windows
        .filter(window => window.role === 'session' || window.role === 'weekly')
        .map(window => ({
            key: window.role,
            label: window.label,
            short: window.role === 'session' ? t.format.hours(5) : t.meters.week,
            percent: window.utilization,
            level: displayLevel(window, now),
            note: windowResetNote(window.resetsAt, now),
        }));
}
