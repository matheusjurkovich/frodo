export type SoloistArch = 'x86_64' | 'arm64' | 'arm32';

export type SoloistEvent = 'waiting' | 'logged-in' | 'playing' | 'paused';

export interface ExitRecord {
    readonly exits: number[];
    readonly giveUp: boolean;
}
