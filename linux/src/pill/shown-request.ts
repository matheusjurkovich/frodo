import {toolLabel} from '../features/claude/claude-sessions.js';
import type {PendingRequest} from '../features/claude/claude-sessions.types.js';
import {ellipsize} from '../shared/format.js';
import type {PillActivity} from './activity-feed.types.js';
import {REPO_CHARS, STEP_CHARS} from './activity-rows.const.js';
import type {Of} from './activity-view.types.js';

export function shownRequest(current: PillActivity | null, peeking: boolean): PendingRequest | null {
    return !peeking && current?.kind === 'claude-permission' ? current.request : null;
}

export function requestPlace(current: PillActivity, queue: readonly PillActivity[]): string {
    return current.kind === 'claude-permission' ? `${current.request.key}|${String(queue.length > 0)}` : '';
}

export function requestText({summary, detail = ''}: PendingRequest): string {
    const whole = detail.replace(/\s+/g, ' ').trim();
    return summary.endsWith('…') && whole.startsWith(summary.slice(0, -1)) ? whole : summary;
}

export function requestOrigin({session, request}: Of<'claude-permission'>): string {
    const tool = ellipsize(toolLabel(request.tool), STEP_CHARS);
    const repo = ellipsize(session.repo, REPO_CHARS);
    return tool === request.summary ? repo : `${tool} · ${repo}`;
}
