import type {ClaudeProfile} from './claude-profile.types.js';
import {isObject, optionalString, parseJson, text} from '../shared/json.js';

export function parseProfiles(json: string): ClaudeProfile[] {
    const list = parseJson(json);
    if (!Array.isArray(list)) return [];
    return list.flatMap((item: unknown) => {
        if (!isObject(item)) return [];
        const configDir = text(item.configDir);
        if (configDir === null) return [];
        return [{id: optionalString(item.id) ?? configDir, label: optionalString(item.label) ?? 'Claude', configDir}];
    });
}

export function expandHome(path: string, home: string): string {
    const trimmed = path.trim().replace(/(.)\/+$/, '$1');
    if (trimmed === '~') return home;
    return trimmed.startsWith('~/') ? `${home}${trimmed.slice(1)}` : trimmed;
}
