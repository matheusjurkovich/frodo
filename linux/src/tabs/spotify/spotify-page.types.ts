import type {SpotifyService} from '../../features/spotify/spotify-service.js';
import type {SoloistService} from '../../features/spotify/soloist-service.js';
import type {IslandHandle} from '../../shared/island-handle.types.js';

export interface SpotifyPageDependencies {
    readonly spotify: SpotifyService;
    readonly soloist: SoloistService;
    readonly island: IslandHandle;
    readonly actions: {
        readonly openSettings: () => void;
    };
}
