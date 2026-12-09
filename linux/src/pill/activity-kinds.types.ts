import type {ActivityKind} from './activity-priority.types.js';

export type Lifetime = 'shown' | 'step' | 'source' | 'until-decided';

export type CoverBreak = 'always' | 'outside-fullscreen' | 'never';

export interface KindPolicy {
    readonly lifetime: Lifetime;
    readonly overlay: boolean;
    readonly breaksCover: CoverBreak;
    readonly staysWhenOpening: boolean;
}

export type KindPolicies = Readonly<Record<ActivityKind, KindPolicy>>;
