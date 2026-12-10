import type {KindPolicies} from './activity-kinds.types.js';

export const KIND_POLICIES: KindPolicies = {
    notification: {lifetime: 'source', overlay: true, breaksCover: 'outside-fullscreen', staysWhenOpening: false},
    volume: {lifetime: 'source', overlay: true, breaksCover: 'never', staysWhenOpening: false},
    recording: {lifetime: 'shown', overlay: false, breaksCover: 'never', staysWhenOpening: false},
    'claude-permission': {lifetime: 'until-decided', overlay: false, breaksCover: 'always', staysWhenOpening: true},
    'claude-waiting': {lifetime: 'shown', overlay: false, breaksCover: 'always', staysWhenOpening: false},
    decision: {lifetime: 'source', overlay: true, breaksCover: 'always', staysWhenOpening: true},
    fault: {lifetime: 'shown', overlay: false, breaksCover: 'never', staysWhenOpening: false},
    meeting: {lifetime: 'shown', overlay: false, breaksCover: 'never', staysWhenOpening: false},
    github: {lifetime: 'source', overlay: false, breaksCover: 'never', staysWhenOpening: false},
    media: {lifetime: 'shown', overlay: false, breaksCover: 'never', staysWhenOpening: false},
    'claude-working': {lifetime: 'step', overlay: false, breaksCover: 'never', staysWhenOpening: false},
};
