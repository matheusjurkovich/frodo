import type {MediaTrack} from '../features/media/media-service.types.js';
import type {PlayerState} from '../features/spotify/spotify.types.js';
import type {PillMediaMode} from '../settings/schema-values.types.js';
import type {PillMedia} from './media-item.types.js';

export function nowPlaying(track: MediaTrack | null, spotify: PlayerState | null): PillMedia | null {
    if (track?.playing) return {title: track.title, album: track.album, coverUrl: track.coverUrl};
    const item = spotify?.playing ? spotify.item : null;
    return item ? {title: item.title, album: item.album ?? '', coverUrl: item.imageUrl ?? ''} : null;
}

export function mediaCaption(media: PillMedia, mode: PillMediaMode): string {
    if (mode === 'cover') return '';
    return mode === 'cover-album' && media.album !== '' ? media.album : media.title;
}
