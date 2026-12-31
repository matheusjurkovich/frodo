import type St from 'gi://St';
import {capitalize} from '../../shared/format.js';
import {t} from '../../shared/i18n/i18n.js';
import {calendarLabels} from '../../shared/shell-internals.js';
import type {NativePart} from '../../shared/ui/native-labels.types.js';
import {DAY_MS, WEEK_DAYS} from './calendar-text.const.js';

export function weekdayAt(column: number, weekStart: number, rtl: boolean): number {
    return (weekStart + (rtl ? WEEK_DAYS - 1 - column : column)) % WEEK_DAYS;
}

export function dayTitle(date: Date, now: Date): string | null {
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (Math.abs(Math.round((date.getTime() - today.getTime()) / DAY_MS)) <= 1) return null;
    const month = t.format.monthsLong[date.getMonth()] ?? '';
    const year = date.getFullYear();
    const day = date.getDate();
    return year === now.getFullYear() ? t.calendar.dayTitle(day, month) : t.calendar.dayTitleWithYear(day, month, year);
}

export function calendarText(actor: St.Widget, part: NativePart): string | null {
    const labels = calendarLabels();
    if (!labels) return null;
    if (actor === labels.month && part === 'text') {
        const {selected} = labels;
        return capitalize(t.calendar.monthTitle(t.format.monthsLong[selected.getMonth()] ?? '', selected.getFullYear()));
    }
    if (actor === labels.day && part === 'text') return dayTitle(labels.date, new Date());
    const column = labels.headings.get(actor);
    if (column === undefined) return null;
    const day = weekdayAt(column, labels.weekStart, labels.rtl);
    return (part === 'text' ? t.format.weekdayLetters[day] : t.format.weekdaysLong[day]) ?? null;
}
