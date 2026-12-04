import type {SpotifyService} from '../../features/spotify/spotify-service.js';
import type {PlayTarget, SpotifyPlaylist} from '../../features/spotify/spotify.types.js';

export interface PlaylistListDependencies {
    readonly spotify: SpotifyService;
    readonly play: (target: PlayTarget) => Promise<unknown>;
    readonly isPlaying: (playlist: SpotifyPlaylist) => boolean;
}
