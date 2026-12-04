import type Clutter from 'gi://Clutter';
import type {SpotifyService} from '../../features/spotify/spotify-service.js';
import type {SpotifydService} from '../../features/spotify/spotifyd-service.js';
import type {WebPlayerService} from '../../features/spotify/webplayer-service.js';
import type {FrodoSettings} from '../../settings/frodo-settings.js';

export interface SpotifySectionDependencies {
    readonly settings: FrodoSettings;
    readonly spotify: SpotifyService;
    readonly spotifyd: SpotifydService;
    readonly webplayer: WebPlayerService;
    readonly grabKeyboard: (focus: Clutter.Actor) => void;
}
