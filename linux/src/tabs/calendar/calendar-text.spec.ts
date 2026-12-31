import {inLanguage} from '../../../tests/fixtures.js';
import {dayTitle, weekdayAt} from './calendar-text.js';

describe('calendar texts', () => {
    const now = new Date(2026, 11, 31, 15);

    it('finds the weekday of a column whatever day the week starts on', () => {
        expect([0, 4, 6].map(column => weekdayAt(column, 0, false))).toEqual([0, 4, 6]);
        expect([0, 4, 6].map(column => weekdayAt(column, 1, false))).toEqual([1, 5, 0]);
    });

    it('counts columns from the right when the computer reads right to left', () => {
        expect([0, 6].map(column => weekdayAt(column, 6, true))).toEqual([5, 6]);
    });

    it('titles a day like gnome does, leaving yesterday, today and tomorrow to it', () => {
        expect([30, 31, 32].map(day => dayTitle(new Date(2026, 11, day), now))).toEqual([null, null, null]);
        expect(inLanguage('en', () => dayTitle(new Date(2026, 11, 25), now))).toBe('December 25');
        expect(inLanguage('en', () => dayTitle(new Date(2027, 0, 4), now))).toBe('January 4, 2027');
        expect(inLanguage('es', () => dayTitle(new Date(2026, 11, 25), now))).toBe('25 de diciembre');
    });
});
