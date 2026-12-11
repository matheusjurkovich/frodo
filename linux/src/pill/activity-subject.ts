import type {PillActivity} from './activity-feed.types.js';

function keys(activity: PillActivity): {readonly subject: readonly unknown[]; readonly details: readonly unknown[]} {
    switch (activity.kind) {
        case 'recording':
            return {subject: [], details: [activity.startedAt]};
        case 'volume':
            return {subject: [], details: [activity.percent]};
        case 'claude-waiting':
        case 'claude-working':
            return {subject: [activity.session.sessionId], details: [activity.session.status, activity.session.step]};
        case 'claude-permission':
            return {subject: [activity.session.sessionId, activity.request.key], details: []};
        case 'decision':
            return {subject: [activity.decided.request.key], details: []};
        case 'fault':
            return {subject: [activity.fault], details: [activity.resting]};
        case 'meeting':
            return {subject: [activity.title, activity.startsAt], details: [activity.url]};
        case 'notification':
            return {subject: [activity.item], details: []};
        case 'github':
            return {subject: [activity.pr.key, activity.pr.kind], details: [activity.more]};
        case 'media':
            return {subject: [activity.track.title, activity.track.artist, activity.track.app], details: [activity.track.coverUrl]};
    }
}

function equal(left: readonly unknown[], right: readonly unknown[]): boolean {
    return left.length === right.length && left.every((value, index) => value === right[index]);
}

export function sameSubject(a: PillActivity | null, b: PillActivity | null): boolean {
    if (a === null || b === null) return a === b;
    return a.kind === b.kind && equal(keys(a).subject, keys(b).subject);
}

export function sameActivity(a: PillActivity | null, b: PillActivity | null): boolean {
    return sameSubject(a, b) && (a === null || b === null || equal(keys(a).details, keys(b).details));
}
