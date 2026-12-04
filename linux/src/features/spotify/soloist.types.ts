import type {RepeatMode} from './spotify.types.js';

export type SoloistArch = 'x86_64' | 'arm64' | 'arm32';

export type SoloistEvent = 'waiting' | 'logged-in' | 'playing' | 'paused';

export interface ExitRecord {
    readonly exits: number[];
    readonly giveUp: boolean;
}

export type SoloistCommand =
    | {readonly kind: 'pause'}
    | {readonly kind: 'resume'}
    | {readonly kind: 'next'}
    | {readonly kind: 'previous'}
    | {readonly kind: 'volume'; readonly volume: number}
    | {readonly kind: 'shuffle'; readonly on: boolean}
    | {readonly kind: 'repeat'; readonly mode: RepeatMode};
