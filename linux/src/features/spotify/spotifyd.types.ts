export type SpotifydArch = 'x86_64' | 'aarch64';

export interface SpotifydAsset {
    readonly arch: SpotifydArch;
    readonly url: string;
    readonly sha512: string;
}

export interface ExitRecord {
    readonly exits: number[];
    readonly giveUp: boolean;
}
