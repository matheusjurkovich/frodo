import {inLanguage} from '../../tests/fixtures.js';
import {claudeMeters} from '../features/claude/claude-usage.js';
import {codexMeters} from '../features/codex/codex-usage.js';
import {geminiMeters} from '../features/gemini/gemini-usage.js';
import type {UsageWindow} from '../features/claude/claude-usage.types.js';
import {quotaAccessibleName, quotaReading, quotaValueClass} from './quota-reading.js';
import type {QuotaSources} from './quota-reading.types.js';

const window = (role: UsageWindow['role'], utilization: number): UsageWindow => ({
    key: role,
    label: role,
    role,
    utilization,
    resetsAt: null,
    totalSeconds: null,
    apiLevel: 'ok',
    isActive: true,
});

const claudeWith = (windows: readonly UsageWindow[]): QuotaSources['claude'] => ({meters: now => claudeMeters(windows, now)});

const sources = (overrides: Partial<QuotaSources> = {}): QuotaSources => ({
    claude: claudeWith([window('session', 30), window('weekly', 90)]),
    codex: {meters: now => codexMeters(null, now)},
    gemini: {meters: () => geminiMeters({requests: 25, limit: 100, perMinute: 0, resetsAt: 0})},
    providerEnabled: () => true,
    showRemaining: false,
    ...overrides,
});

describe('quotaReading', () => {
    it('lê a janela do Claude pelo papel', () => {
        expect(quotaReading('claude-session', sources(), 0)).toEqual({percent: 30, level: 'ok', remaining: false});
        expect(quotaReading('claude-weekly', sources(), 0)?.percent).toBe(90);
    });

    it('mostra o restante quando configurado', () => {
        expect(quotaReading('claude-session', sources({showRemaining: true}), 0)?.percent).toBe(70);
    });

    it('Claude mostra o mesmo número dos outros medidores', () => {
        expect(quotaReading('claude-session', sources({claude: claudeWith([window('session', 105)])}), 0)?.percent).toBe(100);
        const half = sources({claude: claudeWith([window('session', 30.5)]), showRemaining: true});
        expect(quotaReading('claude-session', half, 0)?.percent).toBe(69);
    });

    it('sem janela não há leitura', () => {
        expect(quotaReading('claude-session', sources({claude: claudeWith([])}), 0)).toBeNull();
    });

    it('lê a cota do Gemini com o sufixo', () => {
        expect(quotaReading('gemini-daily', sources(), 0)).toEqual({percent: 25, level: 'ok', remaining: false});
    });

    it('Claude fica crítico na regra própria, antes dos 95%', () => {
        expect(quotaReading('claude-session', sources({claude: claudeWith([window('session', 92)])}), 0)?.level).toBe('crit');
        expect(quotaReading('claude-session', sources({claude: claudeWith([window('session', 85)])}), 0)?.level).toBe('warn');
    });

    it('Claude segue o aviso da API mesmo com uso baixo', () => {
        const warned = {...window('session', 10), apiLevel: 'warn' as const};
        expect(quotaReading('claude-session', sources({claude: claudeWith([warned])}), 0)?.level).toBe('warn');
    });

    it('Claude aparece mesmo com o assistente desligado', () => {
        expect(quotaReading('claude-session', sources({providerEnabled: () => false}), 0)).toEqual({
            percent: 30,
            level: 'ok',
            remaining: false,
        });
    });

    it('Codex fica em aviso até 95%', () => {
        const codex = {
            meters: (now: number) =>
                codexMeters({plan: null, primary: {usedPercent: 92, windowMinutes: 300, resetsAt: now + 1}, secondary: null, at: now}, now),
        };
        expect(quotaReading('codex-session', sources({codex}), 0)).toEqual({percent: 92, level: 'warn', remaining: false});
    });

    it('provedor desativado ou sem dado não tem leitura', () => {
        expect(quotaReading('gemini-daily', sources({providerEnabled: () => false}), 0)).toBeNull();
        expect(quotaReading('codex-session', sources(), 0)).toBeNull();
    });
});

describe('quotaAccessibleName', () => {
    it('descreve a cota com o período', () => {
        expect(quotaAccessibleName('claude-session', {percent: 62, level: 'ok', remaining: false})).toBe(
            'Sessão do Claude: 62% da cota de 5 h usada',
        );
        expect(quotaAccessibleName('claude-weekly', {percent: 34, level: 'ok', remaining: false})).toBe(
            'Semana do Claude: 34% da cota da semana usada',
        );
        expect(quotaAccessibleName('codex-session', {percent: 10, level: 'ok', remaining: false})).toBe(
            'Sessão do Codex: 10% da cota de 5 h usada',
        );
        expect(quotaAccessibleName('codex-weekly', {percent: 20, level: 'ok', remaining: false})).toBe(
            'Semana do Codex: 20% da cota da semana usada',
        );
        expect(quotaAccessibleName('gemini-daily', {percent: 41, level: 'ok', remaining: false})).toBe('Gemini: 41% da cota de hoje usada');
    });

    it('diz que é o restante quando a pílula mostra o restante', () => {
        expect(quotaAccessibleName('claude-session', {percent: 38, level: 'ok', remaining: true})).toBe(
            'Sessão do Claude: 38% da cota de 5 h restante',
        );
        expect(quotaReading('claude-session', sources({showRemaining: true}), 0)?.remaining).toBe(true);
    });

    it('diz o nível quando a cota está alta ou crítica', () => {
        expect(quotaAccessibleName('claude-session', {percent: 85, level: 'warn', remaining: false})).toBe(
            'Sessão do Claude: 85% da cota de 5 h usada, nível alto',
        );
        expect(quotaAccessibleName('claude-session', {percent: 5, level: 'crit', remaining: true})).toBe(
            'Sessão do Claude: 5% da cota de 5 h restante, nível crítico',
        );
    });
});

describe('quotaValueClass', () => {
    it('pinta o número da cota alta ou crítica e volta ao cinza sem leitura', () => {
        expect(quotaValueClass('crit')).toBe('frodo-dim frodo-level-crit');
        expect(quotaValueClass('warn')).toBe('frodo-dim frodo-level-warn');
        expect(quotaValueClass(null)).toBe('frodo-dim');
    });
});

describe('quota read aloud per language', () => {
    it('is one whole sentence in each language', () => {
        const reading = {percent: 42, level: 'warn', remaining: true} as const;
        const aloud = (): string => quotaAccessibleName('claude-session', reading);
        expect(aloud()).toBe('Sessão do Claude: 42% da cota de 5 h restante, nível alto');
        expect(inLanguage('en', aloud)).toBe('Claude session: 42% of the 5 h quota left, high level');
        expect(inLanguage('es', aloud)).toBe('Sesión de Claude: queda 42% de la cuota de 5 h, nivel alto');
        expect(inLanguage('en', () => quotaAccessibleName('gemini-daily', {percent: 1, level: 'ok', remaining: false}))).toBe(
            'Gemini: 1% of the daily quota used',
        );
    });
});
