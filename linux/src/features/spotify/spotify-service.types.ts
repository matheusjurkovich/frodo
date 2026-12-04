import type {SpotifyPlayer} from '../../settings/schema-values.types.js';
import type {FrodoSettings} from '../../settings/frodo-settings.js';
import type {SpotifyBackend} from './spotify-client.types.js';

export type SpotifyStatus = 'no-client-id' | 'signed-out' | 'connecting' | 'ready' | 'error';

export interface SpotifyServiceEvents {
    changed: [];
}

export interface LocalPlayer {
    readonly ready: boolean;
    readonly deviceName: string;
    start(): Promise<boolean>;
}

export interface SpotifyServiceDependencies {
    readonly settings: FrodoSettings;
    readonly backend: SpotifyBackend;
    readonly launchApp: () => boolean;
    readonly localPlayers?: Partial<Record<SpotifyPlayer, LocalPlayer>>;
    readonly localNames?: readonly string[];
    readonly now?: () => number;
    readonly sleep?: (ms: number) => Promise<void>;
}
