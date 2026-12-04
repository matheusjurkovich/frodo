import type {SpotifyService} from '../../features/spotify/spotify-service.js';
import type {LibrespotService} from '../../features/spotify/librespot-service.js';
import type {IslandHandle} from '../../shared/island-handle.types.js';

export interface SpotifyPageDependencies {
    readonly spotify: SpotifyService;
    readonly librespot: LibrespotService;
    readonly island: IslandHandle;
    readonly actions: {
        readonly openSettings: () => void;
    };
}
