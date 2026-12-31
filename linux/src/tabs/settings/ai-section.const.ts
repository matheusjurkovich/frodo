import type {HookedAgent} from '../../features/claude/agent-hooks.types.js';

export const POLL_MINUTES = {min: 1, max: 60} as const;

export const HOOK_PATHS: Record<HookedAgent, string> = {
    claude: '~/.claude/settings.json',
    codex: '~/.codex/hooks.json',
    gemini: '~/.gemini/settings.json',
};

export const HOOK_AGENT_NAMES: Record<HookedAgent, string> = {claude: 'Claude Code', codex: 'Codex', gemini: 'Gemini CLI'};
