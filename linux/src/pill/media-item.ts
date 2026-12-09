import type {MediaTrack} from '../features/media/media-service.types.js';
import type {PillMediaMode} from '../settings/schema-values.types.js';

export function showsMedia(track: MediaTrack | null): boolean {
    return track?.playing === true;
}

export function mediaCaption(track: MediaTrack, mode: PillMediaMode): string {
    if (mode === 'cover') return '';
    return mode === 'cover-album' && track.album !== '' ? track.album : track.title;
}
