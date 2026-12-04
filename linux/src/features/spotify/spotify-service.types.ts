import type {FrodoSettings} from '../../settings/frodo-settings.js';
import type {SpotifyBackend} from './spotify-client.types.js';
import type {SoloistCommand} from './soloist.types.js';

export type SpotifyStatus = 'no-client-id' | 'signed-out' | 'connecting' | 'ready' | 'error';

export interface SpotifyServiceEvents {
    changed: [];
}

export interface LocalPlayer {
    readonly ready: boolean;
    readonly deviceName: string;
    start(): Promise<boolean>;
    control(command: SoloistCommand): boolean;
}

export interface SpotifyServiceDependencies {
    readonly settings: FrodoSettings;
    readonly backend: SpotifyBackend;
    readonly localPlayer?: LocalPlayer;
    readonly now?: () => number;
    readonly sleep?: (ms: number) => Promise<void>;
}
