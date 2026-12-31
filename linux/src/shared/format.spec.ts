import GLib from 'gi://GLib';
import System from 'system';
import {inLanguage} from '../../tests/fixtures.js';
import {
    capitalize,
    ellipsize,
    fixedDecimal,
    formatAgo,
    formatClock,
    formatDate,
    formatDayMonth,
    formatHour,
    formatNumber,
    formatSpan,
    formatTimer,
    formatTokens,
    percentLabel,
    formatUntil,
    homeRelative,
    pad,
    secondsSince,
    setHour12,
} from './format.js';

describe('format', () => {
    it('formata data curta', () => {
        expect(formatDate(new Date(2026, 9, 24))).toBe('Sáb, 24 out');
    });

    it('corta textos longos', () => {
        expect(ellipsize('abc', 40)).toBe('abc');
        expect(ellipsize('a'.repeat(45), 40)).toBe(`${'a'.repeat(39)}…`);
    });
});

describe('formatClock', () => {
    it('hora e minuto com zero à esquerda', () => {
        expect(formatClock(new Date(2026, 9, 27, 7, 5, 9))).toBe('07:05');
    });

    it('segundos só quando pedidos', () => {
        expect(formatClock(new Date(2026, 9, 27, 17, 45, 3), true)).toBe('17:45:03');
    });
});

describe('formatos do redesign', () => {
    const now = Date.UTC(2026, 9, 27, 12);

    it('data do cabeçalho', () => {
        expect(formatDate(new Date(2026, 9, 27))).toBe('Ter, 27 out');
    });

    it('tokens em pt-BR compacto', () => {
        expect([940, 612_000, 148_400, 999_600, 4_100_000, 27_000_000, 1_240_000_000].map(formatTokens)).toEqual([
            '940',
            '612 mil',
            '148 mil',
            '1 mi',
            '4,1 mi',
            '27 mi',
            '1,2 bi',
        ]);
    });

    it('cronômetro de faixa e gravação', () => {
        expect([0, 84, 232, 3725].map(formatTimer)).toEqual(['0:00', '1:24', '3:52', '1:02:05']);
    });

    it('há quanto tempo', () => {
        expect([now - 30e3, now - 9 * 60e3, now - 2 * 3600e3, now - 3 * 86400e3].map(at => formatAgo(at, now))).toEqual([
            'agora',
            '9 min',
            '2 h',
            '3 d',
        ]);
    });

    it('quanto falta', () => {
        expect([now + 5 * 60e3, now + 4 * 60e3 + 10e3, now, now - 60e3].map(at => formatUntil(at, now))).toEqual([
            'Em 5 min',
            'Em 5 min',
            'Agora',
            'Agora',
        ]);
    });

    it('duração de sessão', () => {
        expect([30, 240, 3840].map(formatSpan)).toEqual(['1 min', '4 min', '1 h 04 min']);
    });

    it('segundos desde o início, nunca negativos nem NaN', () => {
        expect([now - 84e3, now, now + 5e3, Number.NaN, Number.POSITIVE_INFINITY].map(at => secondsSince(at, now))).toEqual([
            84, 0, 0, 0, 0,
        ]);
        expect(formatTimer(secondsSince(now + 5e3, now))).toBe('0:00');
        expect(formatTimer(secondsSince(Number.NaN, now))).toBe('0:00');
    });
});

describe('formatadores básicos', () => {
    it('pad completa com zero à esquerda', () => {
        expect(pad(5)).toBe('05');
        expect(pad(12)).toBe('12');
    });

    it('capitalize põe a primeira letra em maiúscula', () => {
        expect(capitalize('mês')).toBe('Mês');
        expect(capitalize('')).toBe('');
    });

    it('fixedDecimal mantém a casa e usa vírgula', () => {
        expect(fixedDecimal(2)).toBe('2,0');
        expect(fixedDecimal(2.46)).toBe('2,5');
    });

    it('percentLabel arredonda para inteiro com o sinal', () => {
        expect(percentLabel(74.6)).toBe('75%');
        expect(percentLabel(0)).toBe('0%');
        expect(percentLabel(0.4)).toBe('0%');
    });

    it('homeRelative troca o home por til e deixa o resto igual', () => {
        expect(homeRelative('/home/eu/Field/api', '/home/eu')).toBe('~/Field/api');
        expect(homeRelative('/home/eu', '/home/eu')).toBe('~');
        expect(homeRelative('/home/eugenio/x', '/home/eu')).toBe('/home/eugenio/x');
        expect(homeRelative('/srv/app', '/home/eu')).toBe('/srv/app');
    });
});

describe('formats per language', () => {
    const afternoon = new Date(2026, 11, 31, 15, 42, 7);

    afterEach(() => {
        setHour12(false);
    });

    it('writes dates the way each language does', () => {
        expect(inLanguage('en', () => formatDate(afternoon))).toBe('Thu, Dec 31');
        expect(inLanguage('es', () => formatDate(afternoon))).toBe('Jue, 31 dic');
        expect(inLanguage('en', () => formatDayMonth(afternoon))).toBe('12/31');
        expect(formatDayMonth(afternoon)).toBe('31/12');
    });

    it('shortens token counts per language with plain spaces', () => {
        const counts = (): string[] => [182_000, 1_500_000, 2_100_000_000].map(formatTokens);
        expect(inLanguage('en', counts)).toEqual(['182K', '1.5M', '2.1B']);
        expect(inLanguage('es', counts)).toEqual(['182 mil', '1,5 M', '2100 M']);
        expect(counts()).toEqual(['182 mil', '1,5 mi', '2,1 bi']);
    });

    it('follows the 12 hour clock whatever the language', () => {
        setHour12(true);
        expect(formatClock(afternoon)).toBe('3:42 PM');
        expect(formatClock(afternoon, true)).toBe('3:42:07 PM');
        expect(formatClock(new Date(2026, 0, 1, 0, 5))).toBe('12:05 AM');
        expect(formatHour(14)).toBe('2 PM');
        expect(inLanguage('es', () => formatClock(afternoon))).toBe('3:42 p. m.');
        setHour12(false);
        expect(inLanguage('en', () => formatClock(afternoon))).toBe('15:42');
        expect(formatHour(9)).toBe('09h');
    });

    it('keeps the 12 hour clock right after the computer changes time zone', () => {
        const zone = GLib.getenv('TZ');
        const moment = Date.UTC(2026, 11, 31, 18, 42, 7);
        const inZone = (name: string | null): string[] => {
            if (name === null) GLib.unsetenv('TZ');
            else GLib.setenv('TZ', name, true);
            System.clearDateCaches();
            return [formatClock(new Date(moment), true), formatHour(14)];
        };
        setHour12(true);
        try {
            expect(inZone('America/Sao_Paulo')).toEqual(['3:42:07 PM', '2 PM']);
            expect(inZone('Europe/Lisbon')).toEqual(['6:42:07 PM', '2 PM']);
        } finally {
            inZone(zone);
        }
    });

    const cases = [
        ['ja', '12月31日(木)', ['18万', '150万', '21億'], '午後3:42', '午後2時'],
        ['de', 'Do., 31. Dez.', ['182.000', '1,5 Mio.', '2,1 Mrd.'], '3:42 PM', '2 PM'],
        ['fr', 'Jeu. 31 déc.', ['182 k', '1,5 M', '2,1 Md'], '3:42 PM', '2 PM'],
        ['ko', '12월 31일 (목)', ['18만', '150만', '21억'], '오후 3:42', '오후 2시'],
    ] as const;
    for (const [code, date, tokens, clock, hour] of cases)
        it(`formats dates, tokens and time in ${code}`, () => {
            setHour12(true);
            expect(inLanguage(code, () => formatDate(afternoon))).toBe(date);
            expect(inLanguage(code, () => [182_000, 1_500_000, 2_100_000_000].map(formatTokens))).toEqual([...tokens]);
            expect(inLanguage(code, () => formatClock(afternoon))).toBe(clock);
            expect(inLanguage(code, () => formatHour(14))).toBe(hour);
        });

    it('groups and splits numbers per language', () => {
        expect(formatNumber(1500)).toBe('1.500');
        expect(inLanguage('en', () => formatNumber(1500))).toBe('1,500');
        expect(inLanguage('en', () => formatNumber(12.345, 2))).toBe('12.35');
        expect(inLanguage('en', () => fixedDecimal(2))).toBe('2.0');
    });

    it('tells elapsed and remaining time in the current language', () => {
        const now = afternoon.getTime();
        expect(inLanguage('en', () => [formatAgo(now, now), formatAgo(now - 9 * 60e3, now)])).toEqual(['now', '9 min']);
        expect(inLanguage('en', () => [formatUntil(now + 5 * 60e3, now), formatUntil(now, now)])).toEqual(['In 5 min', 'Now']);
        expect(inLanguage('es', () => formatUntil(now, now))).toBe('Ahora');
    });
});
