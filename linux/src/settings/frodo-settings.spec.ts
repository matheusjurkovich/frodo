import {createSettings} from '../../tests/fixtures.js';
import {LANGUAGE_CHOICES} from './schema-values.const.js';

describe('FrodoSettings', () => {
    it('expõe os padrões tipados', () => {
        const settings = createSettings();
        expect(settings.closedMode).toBe('compact');
        expect(settings.closedItems).toEqual(['claude-session', 'clock', 'date', 'notifications', 'network', 'battery']);
        expect(settings.monitors).toBe('primary');
        expect(settings.hideTopBar).toBeFalse();
        expect(settings.surfaceStyle).toBe('solid');
        expect(settings.toggleShortcut).toBe('<Super>z');
    });

    it('ignora itens desconhecidos e repetidos e preserva a ordem escolhida', () => {
        const settings = createSettings();
        settings.gsettings.set_strv('closed-items', ['claude-weekly', 'xyz', 'battery', 'battery']);
        expect(settings.closedItems).toEqual(['claude-weekly', 'battery']);
        settings.closedItems = ['ram', 'clock', 'ram'];
        expect(settings.gsettings.get_strv('closed-items')).toEqual(['ram', 'clock']);
    });

    it('lê e grava a posição da pílula, com centro como padrão', () => {
        const settings = createSettings();
        expect(settings.pillPosition).toBe('center');
        settings.pillPosition = 'right';
        expect(settings.gsettings.get_string('pill-position')).toBe('right');
    });

    it('follows the computer language until one is chosen', () => {
        const settings = createSettings();
        expect(settings.language).toBe('auto');
        settings.language = 'es';
        expect(settings.gsettings.get_string('language')).toBe('es');
    });

    it('offers every language the schema accepts', () => {
        const range = createSettings().gsettings.settings_schema.get_key('language').get_range().recursiveUnpack() as [string, string[]];
        expect(range).toEqual(['enum', [...LANGUAGE_CHOICES]]);
    });

    it('avisa mudanças e permite parar de ouvir', () => {
        const settings = createSettings();
        const spy = jasmine.createSpy('changed');
        const off = settings.onChanged(['closed-mode', 'monitors'], spy);
        settings.closedMode = 'minimal';
        off();
        settings.monitors = 'both';
        expect(spy).toHaveBeenCalledTimes(1);
    });

    it('lê e grava as chaves do redesign', () => {
        const settings = createSettings();
        expect(settings.openOnHover).toBeTrue();
        expect(settings.autoClose).toBeFalse();
        expect(settings.hiddenTabs).toEqual(['workspaces', 'mixer', 'performance']);
        settings.gsettings.set_strv('hidden-tabs', ['claude', 'xyz', 'claude']);
        expect(settings.hiddenTabs).toEqual(['claude']);
        settings.collapsedCards = ['apps', 'apps'];
        expect(settings.gsettings.get_strv('collapsed-cards')).toEqual(['apps']);
    });

    it('grava expandir ao passar o mouse e recolher sozinha', () => {
        const settings = createSettings();
        settings.openOnHover = false;
        settings.autoClose = true;
        expect(settings.gsettings.get_boolean('open-on-hover')).toBeFalse();
        expect(settings.gsettings.get_boolean('auto-close')).toBeTrue();
    });

    it('pílula sempre à mostra começa desligada e grava', () => {
        const settings = createSettings();
        expect(settings.alwaysShowPill).toBeFalse();
        settings.alwaysShowPill = true;
        expect(settings.gsettings.get_boolean('always-show-pill')).toBeTrue();
    });

    it('grava as chaves que eram das preferências', () => {
        const settings = createSettings();
        settings.hideTopBar = true;
        settings.claudePollMinutes = 12;
        settings.claudeShowRemaining = true;
        settings.toggleShortcut = '<Super>x';
        settings.claudeShortcut = '<Control><Alt>c';
        expect(settings.hideTopBar).toBeTrue();
        expect(settings.claudePollMinutes).toBe(12);
        expect(settings.claudeShowRemaining).toBeTrue();
        expect(settings.gsettings.get_strv('toggle-shortcut')).toEqual(['<Super>x']);
        expect(settings.claudeShortcut).toBe('<Control><Alt>c');
    });

    it('lê e grava o estilo do fundo', () => {
        const settings = createSettings();
        settings.surfaceStyle = 'clear';
        expect(settings.gsettings.get_string('surface-style')).toBe('clear');
        expect(settings.surfaceStyle).toBe('clear');
    });

    it('lê os padrões do GitHub', () => {
        const settings = createSettings();
        expect(settings.githubEnabled).toBeTrue();
        expect(settings.githubAuth).toBe('gh');
        expect(settings.githubScope).toBe('mine');
        expect(settings.githubRepos).toEqual([]);
        expect(settings.githubAlerts).toEqual(['conflict', 'changes', 'ci', 'review']);
        expect(settings.githubMuted).toEqual([]);
        expect(settings.githubPill).toBeTrue();
        expect(settings.githubNotify).toBeTrue();
        expect(settings.githubBadge).toBeTrue();
        expect(settings.githubPollMinutes).toBe(5);
    });

    it('lê os padrões do Spotify', () => {
        const settings = createSettings();
        expect(settings.spotifyClientId).toBe('');
        expect(settings.soloistIdleMinutes).toBe(15);
    });

    it('grava o client id do Spotify sem espaços nas pontas', () => {
        const settings = createSettings();
        settings.spotifyClientId = '  abc  ';
        expect(settings.gsettings.get_string('spotify-client-id')).toBe('abc');
    });

    it('descarta tipo de alerta do GitHub desconhecido', () => {
        const settings = createSettings();
        settings.gsettings.set_strv('github-alerts', ['ci', 'xyz']);
        expect(settings.githubAlerts).toEqual(['ci']);
    });

    it('grava a lista de repositórios do GitHub sem repetir', () => {
        const settings = createSettings();
        settings.githubRepos = ['a/b', 'c/d', 'a/b'];
        expect(settings.gsettings.get_strv('github-repos')).toEqual(['a/b', 'c/d']);
    });
});
