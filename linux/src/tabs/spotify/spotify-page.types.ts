import type {SpotifyService} from '../../features/spotify/spotify-service.js';
import type {SpotifydService} from '../../features/spotify/spotifyd-service.js';
import type {WebPlayerService} from '../../features/spotify/webplayer-service.js';
import type {FrodoSettings} from '../../settings/frodo-settings.js';
import type {IslandHandle} from '../../shared/island-handle.types.js';

export interface SpotifyPageDependencies {
    readonly spotify: SpotifyService;
    readonly spotifyd: SpotifydService;
    readonly webplayer: WebPlayerService;
    readonly settings: FrodoSettings;
    readonly island: IslandHandle;
    readonly actions: {
        readonly openSettings: () => void;
    };
}
