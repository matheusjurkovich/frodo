import type {SpotifyService} from '../../features/spotify/spotify-service.js';

export type SearchSource = Pick<SpotifyService, 'search' | 'cancelSearch'>;
