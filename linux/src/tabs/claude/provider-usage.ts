import {planLabel} from '../../features/codex/codex-usage.js';
import type {AiProvider} from '../../shared/ai-provider.types.js';
import {MAX_AGE_SECONDS, GEMINI_PLANS, GOOGLE_LOGIN_LIMIT} from './provider-usage.const.js';
import type {UsageSources, ProviderUsage} from './provider-usage.types.js';
import {t} from '../../shared/i18n/i18n.js';

function geminiPlan(limit: number): string | null {
    return limit === GOOGLE_LOGIN_LIMIT ? t.ai.googleLogin : (GEMINI_PLANS[limit] ?? null);
}

export function providerUsage(provider: AiProvider, {settings, claude, codex, gemini}: UsageSources): ProviderUsage {
    switch (provider) {
        case 'claude':
            return {
                meters: now => claude.meters(now),
                plan: () => claude.active?.tier ?? null,
                empty: () => t.ai.signInForQuotas,
                refresh: () => {
                    claude.refreshIfStale(MAX_AGE_SECONDS);
                },
                onChanged: callback => claude.on('changed', callback),
            };
        case 'codex':
            return {
                meters: now => codex.meters(now),
                plan: () => planLabel(codex.limits?.plan ?? null),
                empty: () => (codex.available ? t.ai.codexNoQuota : t.ai.codexNotFound),
                refresh: () => {
                    codex.refreshIfStale(MAX_AGE_SECONDS);
                },
                onChanged: callback => codex.on('changed', callback),
            };
        case 'gemini':
            return {
                meters: () => gemini.meters(),
                plan: () => geminiPlan(settings.geminiDailyLimit),
                empty: () => (gemini.available ? t.ai.readingGemini : t.ai.geminiNotFound),
                refresh: () => {
                    gemini.refreshIfStale(MAX_AGE_SECONDS);
                },
                onChanged: callback => {
                    const off = gemini.on('changed', callback);
                    const offLimit = settings.onChanged('gemini-daily-limit', callback);
                    return () => {
                        off();
                        offLimit();
                    };
                },
            };
    }
}
