import type {MediaTrack} from '../features/media/media-service.types.js';
import {mediaCaption, showsMedia} from './media-item.js';

const track: MediaTrack = {
    title: 'Noites de Outubro',
    artist: 'Banda',
    album: 'Outono',
    coverUrl: 'file:///capa.png',
    lengthUs: null,
    app: 'Spotify',
    playing: true,
    canPrevious: true,
    canNext: true,
};

describe('media-item', () => {
    it('mostra a mídia só enquanto toca', () => {
        expect(showsMedia(track)).toBeTrue();
        expect(showsMedia({...track, playing: false})).toBeFalse();
        expect(showsMedia(null)).toBeFalse();
    });

    it('a legenda segue o modo: nenhuma na capa, a música ou o álbum', () => {
        expect(mediaCaption(track, 'cover')).toBe('');
        expect(mediaCaption(track, 'cover-title')).toBe('Noites de Outubro');
        expect(mediaCaption(track, 'cover-album')).toBe('Outono');
    });

    it('sem álbum, o modo capa e álbum mostra a música', () => {
        expect(mediaCaption({...track, album: ''}, 'cover-album')).toBe('Noites de Outubro');
    });
});
