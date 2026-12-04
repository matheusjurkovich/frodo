import type {SpotifyService} from '../../features/spotify/spotify-service.js';
import type {LibrespotService} from '../../features/spotify/librespot-service.js';
import type {FrodoSettings} from '../../settings/frodo-settings.js';
import type {IslandHandle} from '../../shared/island-handle.types.js';

export interface SpotifyPageDependencies {
    readonly spotify: SpotifyService;
    readonly librespot: LibrespotService;
    readonly settings: FrodoSettings;
    readonly island: IslandHandle;
    readonly actions: {
        readonly openSettings: () => void;
    };
}
