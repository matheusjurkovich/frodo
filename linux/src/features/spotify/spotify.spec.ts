import {
    commandBody,
    errorMessage,
    formatDuration,
    parseCluster,
    parseContextTracks,
    parseLibraryPlaylists,
    parseSearchPage,
    parseUsername,
    playTargetFor,
    remoteUri,
    searchPath,
    targetDevice,
    volumeFromPercent,
    volumePercent,
} from './spotify.js';
import type {SpotifyDevice} from './spotify.types.js';

const device = (id: string, active: boolean, restricted = false): SpotifyDevice => ({
    id,
    name: id,
    type: 'smartphone',
    active,
    restricted,
    volume: 50,
});

describe('spotify', () => {
    it('monta o caminho da busca com a consulta codificada', () => {
        expect(searchPath('track', '  daft punk ', 10.7)).toBe('/search/tracks?q=daft%20punk&offset=10&limit=10');
        expect(searchPath('artist', 'x', -3)).toBe('/search/artists?q=x&offset=0&limit=10');
    });

    it('lê faixas da busca com artistas, álbum e o álbum como contexto', () => {
        const page = parseSearchPage('track', {
            total: 42,
            items: [
                {
                    uri: 'spotify:track:1',
                    name: 'One More Time',
                    artist_names: ['Daft Punk'],
                    album_name: 'Discovery',
                    album_uri: 'spotify:album:9',
                    album_cover_url: 'https://i/1',
                    duration: 320000,
                },
                {name: 'sem uri'},
            ],
        });
        expect(page.total).toBe(42);
        expect(page.items).toEqual([
            {
                kind: 'track',
                uri: 'spotify:track:1',
                title: 'One More Time',
                subtitle: 'Daft Punk · Discovery',
                durationMs: 320000,
                imageUrl: 'https://i/1',
                contextUri: 'spotify:album:9',
            },
        ]);
    });

    it('lê álbuns, artistas e playlists da busca', () => {
        expect(
            parseSearchPage('album', {items: [{uri: 'a', name: 'Discovery', artist_names: ['Daft Punk'], year: 2001}]}).items[0]?.subtitle,
        ).toBe('Daft Punk · 2001');
        expect(parseSearchPage('artist', {items: [{uri: 'r', name: 'Daft Punk', image_url: null}]}).items[0]?.subtitle).toBe('Artista');
        expect(parseSearchPage('playlist', {items: [{uri: 'p', name: 'Mix', owner_username: 'ana'}]}).items[0]?.subtitle).toBe('de ana');
    });

    it('lê as playlists da biblioteca com contagem e dono', () => {
        const page = parseLibraryPlaylists({
            total: 2,
            items: [
                {uri: 'spotify:playlist:1', name: 'Rock', length: 1, owner_username: 'ana', image_url: 'https://i/p'},
                {uri: 'spotify:playlist:2', name: 'Vazia', length: 0, owner_username: '', image_url: null},
            ],
        });
        expect(page.total).toBe(2);
        expect(page.items.map(item => item.subtitle)).toEqual(['1 faixa · de ana', '0 faixas']);
        expect(page.items[0]?.trackCount).toBe(1);
    });

    it('lista as faixas de um contexto, pulando as ainda sem metadados', () => {
        const listing = parseContextTracks({
            ready: true,
            length: 2,
            cached: 1,
            tracks: [
                {uri: 'spotify:track:1', track: {uri: 'spotify:track:1', name: 'A', artist_names: ['X', 'Y'], duration: 1000}},
                {uri: 'spotify:track:2', track: null},
            ],
        });
        expect(listing).toEqual({
            ready: true,
            length: 2,
            cached: 1,
            tracks: [{uri: 'spotify:track:1', title: 'A', artist: 'X, Y', durationMs: 1000}],
        });
        expect(parseContextTracks({ready: false, length: 0, cached: 0, tracks: []}).ready).toBeFalse();
    });

    it('lê o cluster sem o próprio frodo e o que toca no dispositivo ativo', () => {
        const cluster = parseCluster({
            active_device_id: 'phone',
            devices: [
                {
                    id: 'self',
                    name: 'frodo',
                    type: 'computer',
                    volume: 0,
                    is_self: true,
                    is_active: false,
                    is_offline: false,
                    can_transfer: true,
                },
                {
                    id: 'phone',
                    name: 'Celular',
                    type: 'smartphone',
                    volume: 65535,
                    is_self: false,
                    is_active: true,
                    is_offline: false,
                    can_transfer: true,
                },
                {id: 'tv', name: 'TV', type: 'tv', volume: 0, is_self: false, is_active: false, is_offline: true, can_transfer: true},
            ],
            now_playing: {
                context_uri: 'spotify:playlist:1',
                track_uri: 'spotify:track:1',
                track_name: 'A',
                artist_name: 'X',
                album_name: 'Y',
                paused: false,
                playing: true,
                position: 1500,
                duration: 3000,
            },
        });
        expect(cluster.devices.map(item => [item.id, item.active, item.restricted, item.volume])).toEqual([
            ['phone', true, false, 100],
            ['tv', false, true, 0],
        ]);
        expect(cluster.player?.playing).toBeTrue();
        expect(cluster.player?.progressMs).toBe(1500);
        expect(cluster.player?.item?.subtitle).toBe('X · Y');
        expect(cluster.player?.contextUri).toBe('spotify:playlist:1');
    });

    it('sem dispositivo ativo não há player', () => {
        expect(parseCluster({devices: [], now_playing: {track_uri: 'x', playing: true}}).player).toBeNull();
        expect(parseCluster(null)).toEqual({devices: [], player: null});
    });

    it('lê o usuário do status', () => {
        expect(parseUsername({username: 'ana'})).toBe('ana');
        expect(parseUsername({username: ''})).toBeNull();
    });

    it('escolhe o ativo, senão o primeiro que aceita transferência', () => {
        expect(targetDevice([device('a', false), device('b', true)])?.id).toBe('b');
        expect(targetDevice([device('a', false, true), device('b', false)])?.id).toBe('b');
        expect(targetDevice([device('a', false, true)])).toBeNull();
    });

    it('curtidas tocam como coleção do usuário', () => {
        expect(remoteUri('spotify:collection:tracks', 'ana')).toBe('spotify:user:ana:collection');
        expect(remoteUri('spotify:collection:tracks', null)).toBe('spotify:collection:tracks');
        expect(remoteUri('spotify:playlist:1', 'ana')).toBe('spotify:playlist:1');
    });

    it('música da busca toca no álbum dela; o resto toca o próprio contexto', () => {
        expect(
            playTargetFor({
                kind: 'track',
                uri: 't',
                title: '',
                subtitle: '',
                durationMs: null,
                imageUrl: null,
                contextUri: 'spotify:album:1',
            }),
        ).toEqual({uri: 'spotify:album:1', skipTo: 't'});
        expect(
            playTargetFor({kind: 'track', uri: 't', title: '', subtitle: '', durationMs: null, imageUrl: null, contextUri: null}),
        ).toEqual({
            uri: 't',
        });
        expect(
            playTargetFor({kind: 'album', uri: 'a', title: '', subtitle: '', durationMs: null, imageUrl: null, contextUri: null}),
        ).toEqual({
            uri: 'a',
        });
    });

    it('monta o comando remoto', () => {
        expect(JSON.parse(commandBody('d', 'set_volume', {volume: 10}))).toEqual({device_id: 'd', endpoint: 'set_volume', volume: 10});
    });

    it('converte o volume do cluster em porcentagem e de volta', () => {
        expect(volumePercent(32768)).toBe(50);
        expect(volumePercent(-1)).toBe(0);
        expect(volumeFromPercent(100)).toBe(65535);
        expect(volumeFromPercent(150)).toBe(65535);
    });

    it('traduz o status HTTP num aviso', () => {
        expect(errorMessage(404, '/search/tracks?q=x')).toContain('busca');
        expect(errorMessage(429, '/connect/command')).toContain('aguarde');
        expect(errorMessage(0, '/status')).toContain('não respondeu');
        expect(errorMessage(502, '/connect/command')).toContain('não respondeu');
        expect(errorMessage(400, '/connect/command')).toContain('recusou');
    });

    it('formata a duração', () => {
        expect(formatDuration(null)).toBe('');
        expect(formatDuration(61_000)).toBe('1:01');
    });
});
