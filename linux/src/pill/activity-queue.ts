import type {PillActivity} from './activity-feed.types.js';
import {KIND_POLICIES} from './activity-kinds.const.js';
import {PROVIDER_NAMES} from '../shared/ai-provider.const.js';
import {t} from '../shared/i18n/i18n.js';

export function queued(unseen: readonly PillActivity[], current: PillActivity | null): PillActivity[] {
    return unseen.filter(activity => activity !== current && !KIND_POLICIES[activity.kind].overlay);
}

function name(activity: PillActivity): string {
    switch (activity.kind) {
        case 'notification':
        case 'volume':
        case 'decision':
            return '';
        case 'recording':
            return t.pill.queue.recording;
        case 'claude-permission':
        case 'claude-waiting':
            return t.pill.queue.waiting(PROVIDER_NAMES[activity.session.provider]);
        case 'fault':
            return t.pill.queue.fault;
        case 'meeting':
            return t.pill.queue.meeting;
        case 'github':
            return t.pill.queue.github;
        case 'media':
            return t.pill.queue.media;
        case 'claude-working':
            return t.pill.queue.working(PROVIDER_NAMES[activity.session.provider]);
    }
}

export function queueLabel(items: readonly PillActivity[]): string {
    return t.pill.inLine(items.length, items.map(name).join(', '));
}
