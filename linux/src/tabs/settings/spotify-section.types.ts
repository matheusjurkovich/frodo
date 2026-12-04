import type Clutter from 'gi://Clutter';
import type {SpotifyService} from '../../features/spotify/spotify-service.js';
import type {SoloistService} from '../../features/spotify/soloist-service.js';
import type {FrodoSettings} from '../../settings/frodo-settings.js';

export interface SpotifySectionDependencies {
    readonly settings: FrodoSettings;
    readonly spotify: SpotifyService;
    readonly soloist: SoloistService;
    readonly grabKeyboard: (focus: Clutter.Actor) => void;
}
