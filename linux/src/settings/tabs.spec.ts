import {inLanguage} from '../../tests/fixtures.js';
import {TAB_IDS} from './schema-values.const.js';
import {orderedTabs, tabBarLabel, tabLabel, tabToOpen, visibleTabs} from './tabs.js';

describe('abas', () => {
    it('mostra as não ocultas na ordem fixa', () => {
        expect(visibleTabs([])).toEqual([
            'general',
            'calendar',
            'workspaces',
            'claude',
            'notifications',
            'performance',
            'mixer',
            'github',
            'spotify',
        ]);
        expect(visibleTabs(['calendar', 'claude'])).toEqual([
            'general',
            'workspaces',
            'notifications',
            'performance',
            'mixer',
            'github',
            'spotify',
        ]);
    });

    it('nunca fica sem aba', () => {
        expect(visibleTabs([...TAB_IDS])).toEqual(['general']);
        expect(visibleTabs([...TAB_IDS], ['claude', 'general'])).toEqual(['claude']);
    });

    it('segue a ordem escolhida', () => {
        expect(visibleTabs(['calendar'], ['notifications', 'calendar', 'general'])).toEqual(['notifications', 'general']);
    });

    it('completa a ordem gravada com as abas que faltam e descarta as desconhecidas', () => {
        expect(orderedTabs(['claude', 'velha', 'general', 'claude'])).toEqual([
            'claude',
            'general',
            'calendar',
            'workspaces',
            'notifications',
            'performance',
            'mixer',
            'github',
            'spotify',
        ]);
        expect(orderedTabs([])).toEqual([...TAB_IDS]);
    });

    it('abre a primeira visível quando a pedida está oculta', () => {
        expect(tabToOpen('claude', ['general', 'claude'])).toBe('claude');
        expect(tabToOpen('claude', ['calendar', 'notifications'])).toBe('calendar');
    });
});

describe('tab names', () => {
    it('are short only in the tab bar', () => {
        expect([tabLabel('workspaces'), tabBarLabel('workspaces')]).toEqual(['Áreas de trabalho', 'Áreas']);
        expect([tabLabel('mixer'), tabBarLabel('mixer')]).toEqual(['Volume por app', 'Volume']);
        expect(inLanguage('en', () => TAB_IDS.map(tabBarLabel))).toEqual([
            'General',
            'Calendar',
            'Workspaces',
            'AI',
            'Notifications',
            'Performance',
            'Volume',
            'GitHub',
            'Spotify',
        ]);
    });
});
