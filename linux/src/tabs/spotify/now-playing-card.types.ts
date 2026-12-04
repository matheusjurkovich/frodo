import type {SpotifyService} from '../../features/spotify/spotify-service.js';

export interface NowPlayingDependencies {
    readonly spotify: SpotifyService;
}
