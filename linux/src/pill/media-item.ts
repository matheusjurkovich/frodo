import type {MediaTrack} from '../features/media/media-service.types.js';
import type {PlayerState} from '../features/spotify/spotify.types.js';
import type {PillMediaMode} from '../settings/schema-values.types.js';
import type {PillMedia, PlayingMedia} from './media-item.types.js';

export function playingTrack(track: MediaTrack | null, spotify: PlayerState | null): PlayingMedia | null {
    if (track?.playing) return {track, source: 'mpris'};
    const item = spotify?.playing ? spotify.item : null;
    if (!item) return null;
    return {
        source: 'spotify',
        track: {
            title: item.title,
            artist: item.artist ?? '',
            album: item.album ?? '',
            coverUrl: item.imageUrl ?? '',
            lengthUs: item.durationMs === null ? null : item.durationMs * 1000,
            app: 'Spotify',
            playing: true,
            canPrevious: true,
            canNext: true,
        },
    };
}

export function nowPlaying(track: MediaTrack | null, spotify: PlayerState | null): PillMedia | null {
    const playing = playingTrack(track, spotify)?.track;
    return playing ? {title: playing.title, album: playing.album, coverUrl: playing.coverUrl} : null;
}

export function mediaCaption(media: PillMedia, mode: PillMediaMode): string {
    if (mode === 'cover') return '';
    return mode === 'cover-album' && media.album !== '' ? media.album : media.title;
}
