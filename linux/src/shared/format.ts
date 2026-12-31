import {language, t} from './i18n/i18n.js';
import {LOCALES} from './i18n/language.const.js';

const numbers = new Map<string, Intl.NumberFormat>();
const clocks = new Map<string, Intl.DateTimeFormat>();
let hour12 = false;

export function setHour12(value: boolean): void {
    hour12 = value;
}

function cached<F>(formats: Map<string, F>, options: object, create: (locale: string) => F): F {
    const key = `${language()}${JSON.stringify(options)}`;
    const format = formats.get(key) ?? create(LOCALES[language()]);
    formats.set(key, format);
    return format;
}

const plain = (text: string): string => text.replace(/\s/g, ' ');

function number(value: number, options: Intl.NumberFormatOptions): string {
    return plain(cached(numbers, options, locale => new Intl.NumberFormat(locale, options)).format(value));
}

function clock12(time: readonly [number, number, number], shown: Intl.DateTimeFormatOptions): string {
    const options = {...shown, hour: 'numeric', hour12: true, timeZone: 'UTC'} as const;
    return plain(cached(clocks, options, locale => new Intl.DateTimeFormat(locale, options)).format(Date.UTC(2000, 0, 1, ...time)));
}

export const pad = (n: number): string => String(n).padStart(2, '0');

export function formatClock(date = new Date(), showSeconds = false): string {
    const parts = [date.getHours(), date.getMinutes(), date.getSeconds()] as const;
    if (hour12) return clock12(parts, {minute: '2-digit', ...(showSeconds ? {second: '2-digit'} : {})});
    return parts
        .slice(0, showSeconds ? 3 : 2)
        .map(pad)
        .join(':');
}

export function formatHour(hour: number): string {
    return hour12 ? clock12([hour, 0, 0], {}).replace(' Uhr', '') : t.format.hour(pad(hour));
}

export function formatDayMonth(date: Date): string {
    return t.format.dayMonth(date.getDate(), date.getMonth() + 1);
}

export function capitalize(word: string): string {
    return word.charAt(0).toUpperCase() + word.slice(1);
}

export function weekdayLabel(day: number): string {
    return capitalize(t.format.weekdays[day] ?? '');
}

export function formatDate(date: Date): string {
    return t.format.date(weekdayLabel(date.getDay()), date.getDate(), t.format.months[date.getMonth()] ?? '');
}

export function formatNumber(n: number, digits?: number): string {
    return number(n, digits === undefined ? {} : {minimumFractionDigits: digits, maximumFractionDigits: digits});
}

export const percentLabel = (percent: number): string => `${Math.round(percent)}%`;

export const fixedDecimal = (value: number): string => formatNumber(value, 1);

export function formatMoney(amount: number, digits: number, currency: string | null): string {
    const value = number(amount, {minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: false});
    return currency ? `${currency} ${value}` : value;
}

export function formatTokens(n: number): string {
    return number(n, {notation: 'compact', maximumFractionDigits: n < 1e6 ? 0 : 1});
}

export function formatTimer(seconds: number): string {
    const total = Math.floor(seconds);
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor(total / 60) % 60;
    const rest = pad(total % 60);
    return hours > 0 ? `${hours}:${pad(minutes)}:${rest}` : `${minutes}:${rest}`;
}

export function secondsSince(thenMs: number, nowMs: number): number {
    const seconds = (nowMs - thenMs) / 1000;
    return Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
}

export function formatAgo(thenMs: number, nowMs: number): string {
    const minutes = Math.floor((nowMs - thenMs) / 60e3);
    if (minutes < 1) return t.format.now;
    if (minutes < 60) return t.format.minutes(minutes);
    if (minutes < 24 * 60) return t.format.hours(Math.floor(minutes / 60));
    return t.format.days(Math.floor(minutes / (24 * 60)));
}

export function formatUntil(startMs: number, nowMs: number): string {
    const minutes = Math.ceil((startMs - nowMs) / 60e3);
    return minutes > 0 ? t.format.inMinutes(minutes) : capitalize(t.format.now);
}

export function formatSpan(seconds: number): string {
    const minutes = Math.max(1, Math.floor(seconds / 60));
    return minutes < 60 ? t.format.minutes(minutes) : t.format.hoursMinutes(Math.floor(minutes / 60), pad(minutes % 60));
}

export function ellipsize(text: string, max: number): string {
    return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

export function homeRelative(path: string, home: string): string {
    if (path === home) return '~';
    return path.startsWith(`${home}/`) ? `~${path.slice(home.length)}` : path;
}
