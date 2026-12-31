import {inLanguage} from '../../../tests/fixtures.js';
import {
    accountSummary,
    claudeErrorMessage,
    displayLevel,
    effectiveLevel,
    humanDuration,
    normalizeSpend,
    normalizeWindows,
    pacePercent,
    projectionNote,
    shownPace,
    tierIcon,
    tierLabel,
    claudeMeters,
    windowResetNote,
} from './claude-usage.js';
import type {LevelInput} from './claude-usage.types.js';

const NOW = Date.UTC(2026, 9, 24, 12, 0);

const iso = (offsetSeconds: number): string => new Date(NOW + offsetSeconds * 1000).toISOString();

describe('normalizeWindows', () => {
    it('lê limits[] em ordem: sessão, semana e por modelo', () => {
        const windows = normalizeWindows({
            limits: [
                {
                    kind: 'weekly_scoped',
                    group: 'weekly',
                    percent: 80,
                    severity: 'warning',
                    resets_at: 'b',
                    scope: {model: {display_name: 'Opus'}},
                },
                {kind: 'session', group: 'session', percent: 62, resets_at: 'a', is_active: true},
                {kind: 'weekly_all', group: 'weekly', percent: 31, resets_at: 'b'},
            ],
        });
        expect(windows.map(w => [w.role, w.label, w.utilization, w.totalSeconds, w.apiLevel])).toEqual([
            ['session', 'Janela de 5 h', 62, 18000, 'ok'],
            ['weekly', 'Semana', 31, 604800, 'ok'],
            ['scoped', 'Semana · Opus', 80, 604800, 'warn'],
        ]);
        expect(windows[0]?.isActive).toBeTrue();
    });

    it('lê o formato legado com janelas por modelo', () => {
        const windows = normalizeWindows({
            five_hour: {utilization: 10, resets_at: 'a'},
            seven_day: {utilization: 20, resets_at: 'b'},
            seven_day_opus: {utilization: 5, resets_at: 'b'},
        });
        expect(windows.map(w => [w.role, w.label, w.utilization])).toEqual([
            ['session', 'Janela de 5 h', 10],
            ['weekly', 'Semana', 20],
            ['scoped', 'Semana · Opus', 5],
        ]);
    });

    it('nomeia a janela por modelo sem o nome do modelo', () => {
        expect(normalizeWindows({limits: [{kind: 'weekly_scoped', percent: 1}]})[0]?.label).toBe('Semana (por modelo)');
    });

    it('descarta entradas sem porcentagem numérica', () => {
        expect(normalizeWindows({limits: [{kind: 'session', percent: 'x'}]})).toEqual([]);
        expect(normalizeWindows(null)).toEqual([]);
    });
});

describe('normalizeSpend', () => {
    it('lê o bloco spend estruturado', () => {
        expect(
            normalizeSpend({
                spend: {
                    enabled: true,
                    used: {amount_minor: 41654, currency: 'USD', exponent: 2},
                    limit: {amount_minor: 100000, currency: 'USD', exponent: 2},
                    percent: 41.6,
                    severity: 'warning',
                },
            }),
        ).toEqual({used: 'USD 416,54', limit: 'USD 1000,00', percent: 41.6, level: 'warn'});
    });

    it('cai para extra_usage', () => {
        expect(
            normalizeSpend({
                extra_usage: {
                    is_enabled: true,
                    used_credits: 1234,
                    monthly_limit: 5000,
                    decimal_places: 2,
                    currency: 'USD',
                    utilization: 24.68,
                },
            }),
        ).toEqual({used: 'USD 12,34', limit: 'USD 50,00', percent: 25, level: 'ok'});
    });

    it('retorna null sem uso extra', () => {
        expect(normalizeSpend({spend: {enabled: false}, extra_usage: {is_enabled: false}})).toBeNull();
    });
});

describe('ritmo e porcentagem', () => {
    it('calcula o ritmo esperado da janela', () => {
        expect(pacePercent(iso(9000), 18000, NOW)).toBe(50);
        expect(pacePercent(iso(-10), 18000, NOW)).toBeNull();
        expect(pacePercent(null, 18000, NOW)).toBeNull();
    });

    it('mostra usado ou restante', () => {
        expect(shownPace(30, true)).toBe(70);
        expect(shownPace(null, true)).toBeNull();
    });
});

describe('plano da assinatura', () => {
    it('monta o rótulo com multiplicador', () => {
        expect(tierLabel('claude_max', 'default_claude_max_20x')).toBe('MAX 20x');
        expect(tierLabel('pro', null)).toBe('PRO');
        expect(tierLabel(null, null)).toBe('CLAUDE');
    });

    it('escolhe o ícone do plano', () => {
        expect(tierIcon('MAX 20x')).toBe('max');
        expect(tierIcon('ENTERPRISE')).toBe('enterprise');
        expect(tierIcon('CLAUDE')).toBeNull();
    });
});

describe('nível e projeção', () => {
    const window = (utilization: number, remaining: number, apiLevel: 'ok' | 'warn' | 'crit' = 'ok'): LevelInput => ({
        utilization,
        resetsAt: iso(remaining),
        totalSeconds: 18000,
        apiLevel,
    });

    it('fica crítico quando vai acabar bem antes do reset', () => {
        expect(effectiveLevel(window(60, 9000), NOW)).toBe('crit');
        expect(projectionNote(window(60, 9000), false, NOW)).toBe('ritmo alto: acaba em ~1 h 40 min');
    });

    it('avisa quando a projeção passa de 75%', () => {
        expect(effectiveLevel(window(50, 9000), NOW)).toBe('warn');
        expect(projectionNote(window(50, 9000), false, NOW)).toBe('tendência de ~100% até reiniciar');
        expect(projectionNote(window(50, 9000), true, NOW)).toBe('tendência de ~0% restante até reiniciar');
    });

    it('avisa quando acaba pouco antes de reiniciar', () => {
        expect(projectionNote(window(52, 9000), false, NOW)).toBe('no ritmo atual acaba pouco antes de reiniciar');
    });

    it('fica calmo com uso baixo e respeita a severidade da API', () => {
        expect(effectiveLevel(window(20, 9000), NOW)).toBe('ok');
        expect(projectionNote(window(20, 9000), false, NOW)).toBe('');
        expect(effectiveLevel(window(10, 9000, 'warn'), NOW)).toBe('warn');
        expect(effectiveLevel(window(95, 9000), NOW)).toBe('crit');
    });
});

describe('displayLevel', () => {
    const now = Date.UTC(2026, 9, 27, 12);
    const base = {utilization: 0, resetsAt: null, totalSeconds: null, apiLevel: 'ok' as const};

    it('avisa a partir de 80%', () => {
        expect(displayLevel({...base, utilization: 86}, now)).toBe('warn');
        expect(displayLevel({...base, utilization: 62}, now)).toBe('ok');
    });

    it('fica calmo abaixo de 80% e avisa em 80%', () => {
        expect(displayLevel({...base, utilization: 78}, now)).toBe('ok');
        expect(displayLevel({...base, utilization: 79}, now)).toBe('ok');
        expect(displayLevel({...base, utilization: 80}, now)).toBe('warn');
    });

    it('respeita o aviso da API', () => {
        expect(displayLevel({...base, utilization: 50, apiLevel: 'warn'}, now)).toBe('warn');
    });

    it('mantém o crítico da API', () => {
        expect(displayLevel({...base, utilization: 62, apiLevel: 'crit'}, now)).toBe('crit');
    });

    it('medidor do Claude traz o nível da regra do Claude', () => {
        const session = {key: 'five_hour', label: 'Sessão', role: 'session', resetsAt: null, totalSeconds: null, isActive: true} as const;
        const levels = claudeMeters(
            [
                {...session, utilization: 92, apiLevel: 'ok'},
                {...session, key: 'seven_day', role: 'weekly', utilization: 10, apiLevel: 'warn'},
            ],
            0,
        ).map(({level}) => level);
        expect(levels).toEqual(['crit', 'warn']);
    });
});

describe('tempos', () => {
    it('formata durações', () => {
        expect(humanDuration(30)).toBe('30 s');
        expect(humanDuration(600)).toBe('10 min');
        expect(humanDuration(6000)).toBe('1 h 40 min');
        expect(humanDuration(200000)).toBe('2 d 7 h');
    });

    it('descreve quando a janela reinicia e cala sem data válida', () => {
        expect(windowResetNote(iso(7800), NOW)).toBe('Reinicia em 2 h 10 min');
        expect(windowResetNote('lixo', NOW)).toBe('');
        expect(windowResetNote(null, NOW)).toBe('');
    });
});

describe('conta e erros', () => {
    it('resume a conta a partir do perfil da API', () => {
        expect(
            accountSummary({
                account: {display_name: 'Matheus', has_claude_max: true},
                application: {name: 'Claude Code'},
                organization: {subscription_status: 'active', rate_limit_tier: 'default_claude_max_20x'},
            }),
        ).toEqual({who: 'Matheus', plan: 'max', rateLimitTier: 'default_claude_max_20x', subtitle: 'Matheus · Claude Code · ativo'});
        expect(accountSummary({account: {full_name: 'Ana', has_claude_pro: true}, organization: {organization_type: 'team'}})).toEqual({
            who: 'Ana',
            plan: 'team',
            rateLimitTier: null,
            subtitle: 'Ana · Claude',
        });
        expect(accountSummary(null)).toBeNull();
    });

    it('descreve erros em português', () => {
        expect(claudeErrorMessage(401, null)).toBe('Sessão expirada. Entre de novo no Claude Code.');
        expect(claudeErrorMessage(403, 'Sem plano')).toBe('Sem plano');
        expect(claudeErrorMessage(403, null)).toBe('Sem assinatura ativa do Claude nesta conta.');
        expect(claudeErrorMessage(429, null)).toBe('Limite de requisições do Claude; tentando de novo em breve.');
        expect(claudeErrorMessage(null, null)).toBe('Não foi possível falar com o Claude.');
        expect(claudeErrorMessage(500, null)).toBe('Erro do Claude (HTTP 500).');
    });

    it('resume sessão e semana como medidores', () => {
        const now = Date.UTC(2026, 9, 28, 12);
        const window = {totalSeconds: null, apiLevel: 'ok', isActive: true} as const;
        const meters = claudeMeters(
            [
                {
                    ...window,
                    key: 'five_hour',
                    label: 'Sessão atual',
                    role: 'session',
                    utilization: 62,
                    resetsAt: new Date(now + 3600e3).toISOString(),
                },
                {...window, key: 'opus', label: 'Opus', role: 'scoped', utilization: 90, resetsAt: null},
                {...window, key: 'seven_day', label: 'Semana', role: 'weekly', utilization: 34, resetsAt: null},
            ],
            now,
        );
        expect(meters.map(({short, percent, note}) => [short, percent, note])).toEqual([
            ['5 h', 62, 'Reinicia em 1 h'],
            ['Semana', 34, ''],
        ]);
    });
});

describe('usage texts per language', () => {
    it('renames windows that were already read', () => {
        const windows = normalizeWindows({
            limits: [
                {kind: 'session', percent: 1},
                {kind: 'weekly_scoped', percent: 1, scope: {model: {display_name: 'Opus'}}},
            ],
        });
        expect(inLanguage('en', () => windows.map(window => window.label))).toEqual(['5 h window', 'Week · Opus']);
        expect(inLanguage('es', () => windows.map(window => window.label))).toEqual(['Ventana de 5 h', 'Semana · Opus']);
    });

    it('rewrites extra usage that was already read', () => {
        const spend = normalizeSpend({extra_usage: {is_enabled: true, used_credits: 1234, monthly_limit: 5000, currency: 'USD'}});
        expect(inLanguage('en', () => [spend?.used, spend?.limit])).toEqual(['USD 12.34', 'USD 50.00']);
    });

    it('explains an error with the text the api sent, when there is one', () => {
        expect(inLanguage('en', () => claudeErrorMessage(403, null))).toBe('This account has no active Claude subscription.');
        expect(inLanguage('en', () => claudeErrorMessage(403, 'Conta suspensa'))).toBe('Conta suspensa');
        expect(inLanguage('en', () => claudeErrorMessage(500, null))).toBe('Claude error (HTTP 500).');
    });
});
