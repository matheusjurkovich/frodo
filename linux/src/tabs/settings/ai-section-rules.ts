import type {HookedAgent} from '../../features/claude/agent-hooks.types.js';
import type {ClaudeProfile} from '../../settings/claude-profile.types.js';
import {HOOK_AGENT_NAMES, HOOK_PATHS} from './ai-section.const.js';

export function renamedProfiles(profiles: readonly ClaudeProfile[], id: string, text: string): ClaudeProfile[] | null {
    const label = text.trim();
    if (label === '' || !profiles.some(profile => profile.id === id && profile.label !== label)) return null;
    return profiles.map(profile => (profile.id === id ? {...profile, label} : profile));
}

export function folderProblem(path: string, isFolder: boolean, profiles: readonly ClaudeProfile[]): string | null {
    if (!isFolder) return 'Não achei essa pasta. Confira o caminho.';
    return profiles.some(profile => profile.configDir === path) ? 'Esse perfil já está na lista.' : null;
}

export function hookText(agent: HookedAgent, justInstalled: boolean): string {
    const installed = `Hook em ${HOOK_PATHS[agent]}.`;
    return justInstalled ? `${installed} Reinicie o ${HOOK_AGENT_NAMES[agent]} para valer.` : installed;
}
