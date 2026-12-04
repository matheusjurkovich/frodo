import type {LibrespotService} from './librespot-service.js';
import type {SpotifyBackend} from './spotify-client.types.js';

export type SpotifyStatus = 'no-player' | 'signed-out' | 'connecting' | 'ready' | 'error';

export interface SpotifyServiceEvents {
    changed: [];
}

export interface SpotifyServiceDependencies {
    readonly player: LibrespotService;
    readonly backend: SpotifyBackend;
    readonly sleep?: (ms: number) => Promise<void>;
}
