import type {HookedAgent} from '../../features/claude/agent-hooks.types.js';
import type {ClaudeProfile} from '../../settings/claude-profile.types.js';
import {HOOK_AGENT_NAMES, HOOK_PATHS} from './ai-section.const.js';
import {t} from '../../shared/i18n/i18n.js';
import {GEMINI_DAILY_LIMITS} from '../../settings/schema-values.const.js';
import {formatNumber} from '../../shared/format.js';

export function renamedProfiles(profiles: readonly ClaudeProfile[], id: string, text: string): ClaudeProfile[] | null {
    const label = text.trim();
    if (label === '' || !profiles.some(profile => profile.id === id && profile.label !== label)) return null;
    return profiles.map(profile => (profile.id === id ? {...profile, label} : profile));
}

export function folderProblem(path: string, isFolder: boolean, profiles: readonly ClaudeProfile[]): string | null {
    if (!isFolder) return t.settings.ai.folderNotFound;
    return profiles.some(profile => profile.configDir === path) ? t.settings.ai.folderListed : null;
}

export function hookText(agent: HookedAgent, justInstalled: boolean): string {
    const path = HOOK_PATHS[agent];
    return justInstalled ? t.settings.ai.hookInRestart(path, HOOK_AGENT_NAMES[agent]) : t.settings.ai.hookIn(path);
}

export function geminiLimitHint(): string {
    const [google, standard, enterprise] = GEMINI_DAILY_LIMITS;
    return t.settings.ai.dailyLimitHint(formatNumber(google), formatNumber(standard), formatNumber(enterprise));
}
