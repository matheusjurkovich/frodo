import type {SpotifyService} from '../../features/spotify/spotify-service.js';
import type {LibrespotService} from '../../features/spotify/librespot-service.js';

export interface SpotifySectionDependencies {
    readonly spotify: SpotifyService;
    readonly librespot: LibrespotService;
}
