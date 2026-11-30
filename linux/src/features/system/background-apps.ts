import {SCOPE_PATTERN} from './background-apps.const.js';
import type {AppScope} from './background-apps.types.js';

export function trayBusName(item: string): string {
    const end = item.search(/[@/]/);
    return end < 0 ? item : item.slice(0, end);
}

export function appScope(cgroup: string): AppScope | null {
    const line = cgroup.split('\n').find(entry => entry.startsWith('0::'));
    const unit = line?.split('/').pop()?.trim() ?? '';
    const match = SCOPE_PATTERN.exec(unit);
    const appId = match?.[1]?.replace(/\\x2d/g, '-');
    return appId ? {appId, unit} : null;
}
