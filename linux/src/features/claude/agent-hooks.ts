import {HOOK_SCRIPT_NAME, PLANS} from './agent-hooks.const.js';
import {isRecord} from '../../shared/json.js';
import type {HookedAgent} from './agent-hooks.types.js';

export function hasFrodoHooks(text: string | null): boolean {
    return text?.includes(HOOK_SCRIPT_NAME) ?? false;
}

function parseConfig(text: string | null): {config: Record<string, unknown>; hooks: Record<string, unknown>} | null {
    let config: unknown = {};
    if (text !== null && text.trim() !== '') {
        try {
            config = JSON.parse(text);
        } catch {
            return null;
        }
    }
    if (!isRecord(config)) return null;
    const hooks = config.hooks ?? {};
    return isRecord(hooks) ? {config, hooks} : null;
}

function serialize(config: Record<string, unknown>): string {
    return `${JSON.stringify(config, null, 2)}\n`;
}

export function withFrodoHooks(text: string | null, agent: HookedAgent, script: string): string | null {
    const parsed = parseConfig(text);
    if (parsed === null) return null;
    const plan = PLANS[agent];
    const command = `${script} ${agent}`;
    const hooks = {...parsed.hooks};
    for (const event of plan.events) {
        const groups = hooks[event] ?? [];
        if (!Array.isArray(groups)) return null;
        if (JSON.stringify(groups).includes(HOOK_SCRIPT_NAME)) continue;
        hooks[event] = [
            ...(groups as unknown[]),
            {matcher: plan.matcher, hooks: [{...plan.extra, type: 'command', command, timeout: plan.timeout(event)}]},
        ];
    }
    return serialize({...parsed.config, hooks});
}

function withoutFrodoCommand(group: unknown): unknown {
    if (!isRecord(group) || !Array.isArray(group.hooks) || !JSON.stringify(group.hooks).includes(HOOK_SCRIPT_NAME)) return group;
    const others = group.hooks.filter(hook => !JSON.stringify(hook).includes(HOOK_SCRIPT_NAME));
    return others.length === 0 ? null : {...group, hooks: others};
}

export function withoutFrodoHooks(text: string | null): string | null {
    const parsed = text === null ? null : parseConfig(text);
    if (parsed === null) return null;
    const kept = Object.entries(parsed.hooks).flatMap(([event, groups]) => {
        if (!Array.isArray(groups) || !JSON.stringify(groups).includes(HOOK_SCRIPT_NAME)) return [[event, groups] as const];
        const others = groups.map(withoutFrodoCommand).filter(group => group !== null);
        return others.length === 0 ? [] : [[event, others] as const];
    });
    if (kept.length > 0) return serialize({...parsed.config, hooks: Object.fromEntries(kept)});
    return serialize(Object.fromEntries(Object.entries(parsed.config).filter(([key]) => key !== 'hooks')));
}
