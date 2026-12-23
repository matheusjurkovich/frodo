import type {ClosedItem} from '../settings/schema-values.types.js';
import type {AiProvider} from '../shared/ai-provider.types.js';
import {QUOTA_ITEMS} from './closed-items.const.js';
import {closedItemsFor, quotaItemShown, rotatingItems} from './closed-items.js';
import type {QuotaItem} from './closed-items.types.js';

describe('closedItemsFor', () => {
    const items: ClosedItem[] = ['clock', 'battery', 'ram', 'notifications', 'claude-session'];

    it('modo mínimo mostra só o relógio', () => {
        expect(closedItemsFor('minimal', items)).toEqual(['clock']);
    });

    it('modo compacto mostra todos', () => {
        expect(closedItemsFor('compact', items)).toEqual(items);
    });

    it('modo rotativo mantém só o primeiro item de texto', () => {
        expect(closedItemsFor('rotating', items)).toEqual(['clock', 'battery', 'notifications']);
    });

    it('modo rotativo sem item de texto mantém tudo', () => {
        expect(closedItemsFor('rotating', ['clock', 'date'])).toEqual(['clock', 'date']);
    });
});

describe('rotatingItems', () => {
    const items: ClosedItem[] = ['clock', 'battery', 'ram', 'codex-session', 'gemini-daily', 'claude-weekly'];

    it('ignora o que não é texto', () => {
        expect(rotatingItems(['clock', 'ram'], {hasBattery: true, providerEnabled: () => true})).toEqual(['ram']);
    });

    it('tira a bateria quando não há bateria', () => {
        expect(rotatingItems(items, {hasBattery: false, providerEnabled: () => true})).not.toContain('battery');
    });

    it('tira provedor desativado, menos o Claude', () => {
        expect(rotatingItems(items, {hasBattery: true, providerEnabled: provider => provider === 'gemini'})).toEqual([
            'battery',
            'ram',
            'gemini-daily',
            'claude-weekly',
        ]);
    });
});

describe('quotaItemShown', () => {
    it('mostra a cota do assistente ligado e a do Claude sempre', () => {
        const enabled = (provider: AiProvider): boolean => provider === 'gemini';
        const items: QuotaItem[] = ['claude-session', 'codex-weekly', 'gemini-daily'];
        expect(items.map(item => quotaItemShown(item, enabled))).toEqual([true, false, true]);
    });
});

describe('QUOTA_ITEMS', () => {
    it('o anel e o texto rotativo mostram o período da cota semanal', () => {
        expect(QUOTA_ITEMS['claude-session'].ringSuffix).toBe('');
        expect(QUOTA_ITEMS['claude-weekly'].ringSuffix).toBe(' · 7d');
        expect(QUOTA_ITEMS['codex-weekly'].ringSuffix).toBe(' · 7d');
        expect(QUOTA_ITEMS['gemini-daily'].ringSuffix).toBe(' hoje');
        expect(QUOTA_ITEMS['claude-weekly'].suffix).toBe(' · 7d');
        expect(QUOTA_ITEMS['codex-weekly'].suffix).toBe(' · 7d');
    });
});
