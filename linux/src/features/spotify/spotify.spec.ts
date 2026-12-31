import {inLanguage} from '../../../tests/fixtures.js';
import {
    callbackPage,
    parseTrack,
    trackCount,
    canListItems,
    classifyError,
    findLocalDevice,
    formatDuration,
    parseAccount,
    parseDevices,
    mprisMetadata,
    mprisPosition,
    mprisStatus,
    nameInitials,
    parsePlayer,
    parsePlaylistItems,
    parsePlaylists,
    parseSavedTracks,
    parseSearch,
    pickImage,
    playBody,
    playlistNote,
    playTargetFor,
    isPlayingTarget,
    savedSubtitle,
    searchUrl,
    withPatch,
} from './spotify.js';

const track = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
    id: 't1',
    uri: 'spotify:track:t1',
    name: 'Chuva de verão',
    duration_ms: 221000,
    artists: [{name: 'Banda Aurora'}, {name: 'Lia Marés'}],
    album: {
        name: 'Estações',
        images: [
            {url: 'g', width: 640},
            {url: 'p', width: 64},
            {url: 'm', width: 300},
        ],
    },
    ...overrides,
});

describe('regra pura do Spotify', () => {
    it('monta a pesquisa com no máximo 10 itens por tipo', () => {
        expect(searchUrl(' chuva de verão ', 20)).toBe(
            'https://api.spotify.com/v1/search?q=chuva%20de%20ver%C3%A3o&type=track,artist,album,playlist&limit=10&offset=20',
        );
        expect(searchUrl('a', -3)).toContain('offset=0');
    });

    it('lê os resultados da pesquisa e ignora itens quebrados ou nulos', () => {
        const results = parseSearch({
            tracks: {total: 120, items: [track(), null, {name: 'sem id'}]},
            artists: {total: 2, items: [{id: 'a1', uri: 'spotify:artist:a1', name: 'Banda Aurora', images: []}]},
            albums: {
                total: 1,
                items: [
                    {id: 'b1', uri: 'spotify:album:b1', name: 'Estações', release_date: '2024-03-01', artists: [{name: 'Banda Aurora'}]},
                ],
            },
            playlists: {
                total: 1,
                items: [
                    null,
                    {id: 'p1', uri: 'spotify:playlist:p1', name: 'Foco', owner: {id: 'u', display_name: 'Ana'}, items: {total: 1}},
                ],
            },
        });
        expect(results.track.length).toBe(1);
        expect(results.track[0]?.subtitle).toBe('Banda Aurora, Lia Marés · Estações');
        expect(results.track[0]?.imageUrl).toBe('p');
        expect(results.artist[0]?.subtitle).toBe('Artista');
        expect(results.album[0]?.subtitle).toBe('Álbum · Banda Aurora · 2024');
        expect(results.playlist[0]?.subtitle).toBe('1 faixa · de Ana');
        expect(results.total.track).toBe(120);
    });

    it('escolhe a menor capa que ainda tem a largura mínima, ou a maior que houver', () => {
        expect(
            pickImage([
                {url: 'g', width: 640},
                {url: 'm', width: 300},
            ]),
        ).toBe('m');
        expect(
            pickImage([
                {url: 'a', width: 32},
                {url: 'b', width: 48},
            ]),
        ).toBe('b');
        expect(pickImage([{url: 'x'}])).toBe('x');
        expect(pickImage(null)).toBeNull();
    });

    it('lê suas playlists com dono, colaborativa e total de faixas no formato novo e no antigo', () => {
        const page = parsePlaylists({
            next: 'https://api.spotify.com/v1/me/playlists?offset=50',
            items: [
                {id: 'p1', uri: 'spotify:playlist:p1', name: 'Foco', owner: {id: 'eu'}, items: {total: 42}},
                {id: 'p2', uri: 'spotify:playlist:p2', name: 'Velha', owner: {id: 'outro'}, collaborative: true, tracks: {total: 3}},
            ],
        });
        expect(page.items.map(item => item.trackCount)).toEqual([42, 3]);
        expect(page.next).toContain('offset=50');
        const [mine, shared] = page.items;
        if (!mine || !shared) throw new Error('sem playlists');
        expect(canListItems(mine, 'eu')).toBeTrue();
        expect(canListItems(mine, 'outro')).toBeFalse();
        expect(canListItems(shared, 'eu')).toBeTrue();
        expect(canListItems(mine, '')).toBeFalse();
    });

    it('conta no singular com 1, no plural com o resto e com ponto no milhar', () => {
        expect([0, 1, 2, 1234].map(n => trackCount(n))).toEqual(['0 faixas', '1 faixa', '2 faixas', '1.234 faixas']);
        const [playlist] = parsePlaylists({
            items: [{id: 'p1', uri: 'spotify:playlist:p1', name: 'Longa', owner: {id: 'u', display_name: 'Ana'}, items: {total: 1234}}],
        }).items;
        expect(playlist?.subtitle).toBe('1.234 faixas · de Ana');
    });

    it('iniciais: primeira e última palavra do nome, ou as duas primeiras letras quando há uma só', () => {
        expect(nameInitials('Maria Jardim')).toBe('MJ');
        expect(nameInitials('  ana de souza  lima ')).toBe('AL');
        expect(nameInitials('ana')).toBe('AN');
        expect(nameInitials('élcio')).toBe('ÉL');
        expect(nameInitials('🎧ana')).toBe('🎧A');
        expect(nameInitials('')).toBe('?');
    });

    it('lê as faixas da playlist em items.item e cai para track', () => {
        const tracks = parsePlaylistItems({
            items: [{item: track()}, {track: track({id: 't2', uri: 'spotify:track:t2', name: 'Outra'})}, {item: null}],
        });
        expect(tracks.map(item => item.title)).toEqual(['Chuva de verão', 'Outra']);
        expect(tracks[0]?.artist).toBe('Banda Aurora, Lia Marés');
    });

    it('lê as músicas curtidas com o total', () => {
        const saved = parseSavedTracks({total: 321, items: [{added_at: 'x', track: track()}, {track: null}]});
        expect(saved.total).toBe(321);
        expect(saved.tracks.map(item => item.uri)).toEqual(['spotify:track:t1']);
        expect(parseSavedTracks(null)).toEqual({tracks: [], total: 0});
    });

    it('curtidas dizem quantas tocam quando passam do limite', () => {
        expect(savedSubtitle(50)).toBe('50 faixas');
        expect(savedSubtitle(128)).toBe('128 faixas · toca as 50 mais recentes');
    });

    it('playlist maior que o limite avisa que a lista mostrada é parcial', () => {
        expect(playlistNote(50, 50)).toBeNull();
        expect(playlistNote(1234, 50)).toBe('Aqui aparecem as 50 primeiras de 1.234 faixas. Ao tocar, a playlist vai até o fim.');
    });

    it('playlist sem faixa para mostrar diz se está vazia ou se o Spotify não entrega a lista', () => {
        expect(playlistNote(0, 0)).toBe('Esta playlist está vazia.');
        expect(playlistNote(12, 0)).toBe('O Spotify não mostra as faixas desta playlist.');
    });

    it('a faixa traz os artistas, para a atividade de música mostrar', () => {
        expect(parsePlayer({is_playing: true, item: track()})?.item?.artist).toBe('Banda Aurora, Lia Marés');
    });

    it('a faixa traz o nome do álbum, para a pílula mostrar', () => {
        expect(parsePlayer({is_playing: true, item: track()})?.item?.album).toBe('Estações');
    });

    it('lê o player e os dispositivos', () => {
        const state = parsePlayer({
            is_playing: true,
            shuffle_state: true,
            repeat_state: 'track',
            progress_ms: 1000,
            item: track(),
            context: {uri: 'spotify:playlist:p1'},
            device: {id: 'd1', name: 'frodo', type: 'Computer', is_active: true, volume_percent: 70},
        });
        expect(state?.repeat).toBe('track');
        expect(state?.device?.volume).toBe(70);
        expect(state?.contextUri).toBe('spotify:playlist:p1');
        expect(parsePlayer(null)).toBeNull();
        expect(parsePlayer({repeat_state: 'xyz'})?.repeat).toBe('off');
        const devices = parseDevices({
            devices: [{id: 'd1', name: 'frodo'}, {name: 'sem id'}, {id: 'd2', name: 'Celular', is_restricted: true}],
        });
        expect(devices.map(device => device.id)).toEqual(['d1', 'd2']);
        expect(findLocalDevice(devices, ['frodo'])?.id).toBe('d1');
        expect(findLocalDevice(devices, ['Celular'])).toBeNull();
    });

    it('lê a conta mesmo sem nome de exibição', () => {
        expect(parseAccount({id: 'u1', display_name: 'Ana'})).toEqual({id: 'u1', name: 'Ana'});
        expect(parseAccount({id: 'u1'})).toEqual({id: 'u1', name: 'u1'});
        expect(parseAccount({})).toBeNull();
    });

    it('monta o corpo do play para música, contexto e contexto a partir de uma faixa', () => {
        expect(playBody({kind: 'tracks', uris: ['spotify:track:t1']})).toBe('{"uris":["spotify:track:t1"]}');
        expect(playBody({kind: 'tracks', uris: ['a', 'b'], offsetUri: 'b'})).toBe('{"uris":["a","b"],"offset":{"uri":"b"}}');
        expect(playBody({kind: 'context', uri: 'spotify:album:b1'})).toBe('{"context_uri":"spotify:album:b1"}');
        expect(playBody({kind: 'context', uri: 'spotify:playlist:p1', offsetUri: 'spotify:track:t1'})).toBe(
            '{"context_uri":"spotify:playlist:p1","offset":{"uri":"spotify:track:t1"}}',
        );
        const item = parseSearch({artists: {items: [{id: 'a1', uri: 'spotify:artist:a1', name: 'A'}]}}).artist[0];
        if (!item) throw new Error('sem artista');
        expect(playTargetFor(item)).toEqual({kind: 'context', uri: 'spotify:artist:a1'});
    });

    it('classifica os erros da API', () => {
        const body = (reason: string, message = ''): string => JSON.stringify({error: {status: 0, message, reason}});
        expect(classifyError(401, '', null).kind).toBe('unauthorized');
        expect(classifyError(403, body('PREMIUM_REQUIRED'), null).message).toBe('O Spotify só deixa controlar o player com Premium.');
        expect(classifyError(403, body('', 'User not registered in the Developer Dashboard'), null).kind).toBe('not-allowed');
        expect(classifyError(404, body('NO_ACTIVE_DEVICE'), null).kind).toBe('no-device');
        expect(classifyError(429, '{"error":{"reason":"QUOTA_EXCEEDED"}}', '12')).toEqual({
            kind: 'rate-limited',
            message: 'Muitas chamadas ao Spotify, aguarde.',
            retryAfterSeconds: 12,
        });
        expect(classifyError(429, 'não é json', null).retryAfterSeconds).toBe(5);
        expect(classifyError(0, '', null).kind).toBe('offline');
        expect(classifyError(503, '', null).kind).toBe('offline');
        expect(classifyError(400, '', null).kind).toBe('other');
    });

    it('formata a duração', () => {
        expect(formatDuration(221000)).toBe('3:41');
        expect(formatDuration(5000)).toBe('0:05');
        expect(formatDuration(null)).toBe('');
    });

    describe('withPatch', () => {
        const base = parsePlayer({
            device: {id: 'd1', name: 'PC', type: 'Computer', is_active: true, is_restricted: false, volume_percent: 40},
            is_playing: true,
            shuffle_state: false,
            repeat_state: 'off',
            progress_ms: 10000,
            item: track(),
        });

        it('pausar congela o progresso no ponto em que a música estava', () => {
            const paused = withPatch(base, {playing: false}, 1500);
            expect(paused?.playing).toBeFalse();
            expect(paused?.progressMs).toBe(11500);
        });

        it('volume vai para o dispositivo e o resto fica igual', () => {
            const louder = withPatch(base, {volume: 80}, 1500);
            expect(louder?.device?.volume).toBe(80);
            expect(louder?.progressMs).toBe(10000);
            expect(louder?.playing).toBeTrue();
        });

        it('sem player continua sem player', () => {
            expect(withPatch(null, {playing: true}, 0)).toBeNull();
        });

        it('alvo tocando: música pela uri, playlist pelo contexto e pela faixa escolhida', () => {
            const playing = {...base, contextUri: 'spotify:playlist:p1'} as typeof base;
            expect(isPlayingTarget(playing, {kind: 'tracks', uris: ['spotify:track:t1']})).toBeTrue();
            expect(isPlayingTarget(playing, {kind: 'tracks', uris: ['spotify:track:t2']})).toBeFalse();
            expect(isPlayingTarget(playing, {kind: 'context', uri: 'spotify:playlist:p1'})).toBeTrue();
            expect(isPlayingTarget(playing, {kind: 'context', uri: 'spotify:playlist:p1', offsetUri: 'spotify:track:t9'})).toBeFalse();
            expect(isPlayingTarget(withPatch(playing, {playing: false}, 0), {kind: 'tracks', uris: ['spotify:track:t1']})).toBeFalse();
        });
    });
});

describe('MPRIS do player do frodo', () => {
    const playing = parsePlayer({is_playing: true, item: track()});

    it('status segue o player: tocando, pausado ou parado sem faixa', () => {
        expect(mprisStatus(playing)).toBe('Playing');
        expect(mprisStatus(parsePlayer({is_playing: false, item: track()}))).toBe('Paused');
        expect(mprisStatus(parsePlayer({is_playing: false}))).toBe('Stopped');
        expect(mprisStatus(null)).toBe('Stopped');
    });

    it('metadados trazem faixa, artistas, álbum, capa e duração em microssegundos', () => {
        expect(mprisMetadata(playing)).toEqual({
            trackId: '/org/mpris/MediaPlayer2/frodo/track/t1',
            title: 'Chuva de verão',
            artist: 'Banda Aurora, Lia Marés',
            album: 'Estações',
            artUrl: 'p',
            lengthUs: 221000000,
        });
        expect(mprisMetadata(null)).toBeNull();
    });

    it('posição em microssegundos anda com o tempo só tocando e para no fim da faixa', () => {
        const at = parsePlayer({is_playing: true, progress_ms: 41000, item: track()});
        expect(mprisPosition(at, 2000)).toBe(43000000);
        expect(mprisPosition(withPatch(at, {playing: false}, 0), 2000)).toBe(41000000);
        expect(mprisPosition(at, 999000)).toBe(221000000);
        expect(mprisPosition(parsePlayer({is_playing: true, item: track()}), 2000)).toBe(0);
        expect(mprisPosition(null, 2000)).toBe(0);
    });
});

describe('spotify texts per language', () => {
    it('describes results and playlists in the current language', () => {
        const search = {
            artists: {items: [{id: 'a', uri: 'u:a', name: 'Ana'}], total: 1},
            albums: {items: [{id: 'b', uri: 'u:b', name: 'Disco', artists: [{name: 'Ana'}], release_date: '2020-01-01'}], total: 1},
            playlists: {items: [{id: 'p', uri: 'u:p', name: 'Foco', owner: {display_name: 'Leo'}, tracks: {total: 1200}}], total: 1},
        };
        const found = inLanguage('en', () => parseSearch(search));
        expect([found.artist[0]?.subtitle, found.album[0]?.subtitle, found.playlist[0]?.subtitle]).toEqual([
            'Artist',
            'Album · Ana · 2020',
            '1,200 songs · by Leo',
        ]);
        expect(inLanguage('en', () => savedSubtitle(1))).toBe('1 song');
        expect(inLanguage('en', () => savedSubtitle(321))).toBe('321 songs · plays the latest 50');
        expect(inLanguage('en', () => playlistNote(321, 50))).toBe(
            'These are the first 50 of 321 songs. Playing it goes through the whole playlist.',
        );
    });

    it('names a track without a name when it is shown, not when it arrives', () => {
        const item = parseTrack({id: 't', uri: 'u:t'});
        expect(item?.title).toBe('Faixa sem nome');
        expect(inLanguage('en', () => item?.title)).toBe('Untitled track');
    });

    it('closes the login page in the current language', () => {
        expect(callbackPage()).toContain('<html lang="pt-BR">');
        const page = inLanguage('en', () => callbackPage());
        expect(page).toContain('<html lang="en-US">');
        expect(page).toContain('<h1>Done</h1><p>You can close this tab and go back to the island.</p>');
    });
});
