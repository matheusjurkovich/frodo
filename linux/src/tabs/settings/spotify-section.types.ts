import type Clutter from 'gi://Clutter';
import type {SpotifyService} from '../../features/spotify/spotify-service.js';
import type {LibrespotService} from '../../features/spotify/librespot-service.js';
import type {FrodoSettings} from '../../settings/frodo-settings.js';

export interface SpotifySectionDependencies {
    readonly settings: FrodoSettings;
    readonly spotify: SpotifyService;
    readonly librespot: LibrespotService;
    readonly grabKeyboard: (focus: Clutter.Actor) => void;
}
