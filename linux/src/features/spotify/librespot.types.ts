export type LibrespotArch = 'x86_64' | 'arm64';

export interface LibrespotAsset {
    readonly arch: LibrespotArch;
    readonly url: string;
    readonly sha256: string;
}

export interface ExitRecord {
    readonly exits: number[];
    readonly giveUp: boolean;
}
