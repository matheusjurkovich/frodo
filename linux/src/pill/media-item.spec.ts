import type {MediaTrack} from '../features/media/media-service.types.js';
import type {PlayerState} from '../features/spotify/spotify.types.js';
import {mediaCaption, nowPlaying, playingTrack} from './media-item.js';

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

const frodo: PlayerState = {
    device: {id: 'd1', name: 'frodo', type: 'Computer', active: true, restricted: false, volume: 70},
    playing: true,
    shuffle: false,
    repeat: 'off',
    progressMs: 1000,
    item: {
        kind: 'track',
        id: 't1',
        uri: 'spotify:track:t1',
        title: "Tears Don't Fall",
        subtitle: 'Bullet For My Valentine · The Poison',
        durationMs: 348000,
        imageUrl: 'https://i.scdn.co/capa',
        album: 'The Poison',
        artist: 'Bullet For My Valentine',
    },
    contextUri: null,
};

describe('media-item', () => {
    it('mostra a mídia do player MPRIS só enquanto toca', () => {
        expect(nowPlaying(track, null)).toEqual({title: 'Noites de Outubro', album: 'Outono', coverUrl: 'file:///capa.png'});
        expect(nowPlaying({...track, playing: false}, null)).toBeNull();
        expect(nowPlaying(null, null)).toBeNull();
    });

    it('o Spotify do frodo entra quando nenhum player MPRIS toca', () => {
        expect(nowPlaying({...track, playing: false}, frodo)).toEqual({
            title: "Tears Don't Fall",
            album: 'The Poison',
            coverUrl: 'https://i.scdn.co/capa',
        });
    });

    it('o player MPRIS tocando vence o Spotify do frodo', () => {
        expect(nowPlaying(track, frodo)?.title).toBe('Noites de Outubro');
    });

    it('o player do frodo vira faixa tocando, com o Spotify como fonte', () => {
        expect(playingTrack(null, frodo)).toEqual({
            source: 'spotify',
            track: {
                title: "Tears Don't Fall",
                artist: 'Bullet For My Valentine',
                album: 'The Poison',
                coverUrl: 'https://i.scdn.co/capa',
                lengthUs: 348000000,
                app: 'Spotify',
                playing: true,
                canPrevious: true,
                canNext: true,
            },
        });
    });

    it('player MPRIS tocando vem com o MPRIS como fonte', () => {
        expect(playingTrack(track, frodo)).toEqual({source: 'mpris', track});
    });

    it('Spotify do frodo pausado ou sem faixa não entra', () => {
        expect(nowPlaying(null, {...frodo, playing: false})).toBeNull();
        expect(nowPlaying(null, {...frodo, item: null})).toBeNull();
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
