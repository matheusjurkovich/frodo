import type {MediaTrack} from '../features/media/media-service.types.js';

export type MediaSource = 'mpris' | 'spotify';

export interface PlayingMedia {
    readonly track: MediaTrack;
    readonly source: MediaSource;
}

export interface PillMedia {
    readonly title: string;
    readonly album: string;
    readonly coverUrl: string;
}
