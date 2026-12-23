import {fakeTimers} from '../../../tests/fixtures.js';
import type {FakeTimers} from '../../../tests/fixtures.js';
import type {SearchResults, SpotifyItem} from '../../features/spotify/spotify.types.js';
import {SEARCH_DELAY_MS} from './spotify-search.const.js';
import {SpotifySearch} from './spotify-search.js';

interface Call {
    readonly query: string;
    readonly offset: number | undefined;
    readonly reply: (results: SearchResults | null) => Promise<void>;
    readonly fail: (message: string) => Promise<void>;
}

function results(...ids: string[]): SearchResults {
    const track = ids.map((id): SpotifyItem => ({
        kind: 'track',
        id,
        uri: `spotify:track:${id}`,
        title: id,
        subtitle: '',
        durationMs: null,
        imageUrl: null,
    }));
    return {track, artist: [], album: [], playlist: [], total: {track: 30, artist: 0, album: 0, playlist: 0}};
}

async function flush(): Promise<void> {
    for (let turn = 0; turn < 5; turn++) await Promise.resolve();
}

describe('SpotifySearch', () => {
    let timers: FakeTimers;
    let calls: Call[];
    let search: SpotifySearch;

    function call(index: number): Call {
        const found = calls[index];
        if (!found) throw new Error(`nenhum pedido ${String(index)}`);
        return found;
    }

    beforeEach(() => {
        timers = fakeTimers();
        calls = [];
        search = new SpotifySearch({
            search: (query, offset) =>
                new Promise((resolve, reject) => {
                    calls.push({
                        query,
                        offset,
                        reply: value => {
                            resolve(value);
                            return flush();
                        },
                        fail: message => {
                            reject(new Error(message));
                            return flush();
                        },
                    });
                }),
            cancelSearch: () => undefined,
        });
    });

    afterEach(() => {
        search.destroy();
    });

    it('avisa que está pesquisando desde a primeira tecla até a resposta', async () => {
        const seen: boolean[] = [];
        search.on('changed', () => seen.push(search.pending));
        search.type('lia');
        expect(seen).toEqual([true]);
        timers.fire(SEARCH_DELAY_MS);
        expect(call(0).query).toBe('lia');
        expect(search.pending).toBeTrue();
        await call(0).reply(results('a'));
        expect(search.pending).toBeFalse();
        expect(search.query).toBe('lia');
        expect(search.results?.track.map(item => item.id)).toEqual(['a']);
    });

    it('resposta antiga não apaga o aviso da pesquisa que ainda vai sair', async () => {
        search.type('lia');
        timers.fire(SEARCH_DELAY_MS);
        search.type('lia m');
        await call(0).reply(results('a'));
        expect(search.query).toBe('lia');
        expect(search.pending).toBeTrue();
    });

    it('falha mostra o motivo, para de esperar e tentar de novo pesquisa outra vez', async () => {
        search.type('lia');
        timers.fire(SEARCH_DELAY_MS);
        await call(0).fail('Sem conexão com o Spotify.');
        expect(search.error).toBe('Sem conexão com o Spotify.');
        expect(search.pending).toBeFalse();
        void search.run();
        expect(search.pending).toBeTrue();
        await call(1).reply(results('a'));
        expect(search.error).toBeNull();
        expect(search.pending).toBeFalse();
    });

    it('apagar o texto limpa os resultados, o erro e a espera', async () => {
        search.type('lia');
        timers.fire(SEARCH_DELAY_MS);
        await call(0).fail('Sem conexão com o Spotify.');
        search.type('l');
        expect(search.error).toBeNull();
        expect(search.results).toBeNull();
        expect(search.pending).toBeFalse();
    });

    it('falha de uma pesquisa já apagada ou trocada não aparece', async () => {
        search.type('lia');
        timers.fire(SEARCH_DELAY_MS);
        search.type('');
        await call(0).fail('Sem conexão com o Spotify.');
        expect(search.error).toBeNull();
        search.type('trio');
        timers.fire(SEARCH_DELAY_MS);
        void search.run();
        await call(1).fail('Sem conexão com o Spotify.');
        expect(search.error).toBeNull();
        expect(search.pending).toBeTrue();
    });

    it('mais resultados entram no fim do tipo pedido', async () => {
        search.type('lia');
        timers.fire(SEARCH_DELAY_MS);
        await call(0).reply(results('a', 'b'));
        void search.more('track');
        expect(search.loadingMore).toBeTrue();
        expect(call(1).offset).toBe(2);
        await call(1).reply(results('c'));
        expect(search.loadingMore).toBeFalse();
        expect(search.results?.track.map(item => item.id)).toEqual(['a', 'b', 'c']);
    });

    it('mais resultados espera a pesquisa em andamento, para não cancelar a resposta dela', async () => {
        search.type('lia');
        timers.fire(SEARCH_DELAY_MS);
        await call(0).reply(results('a'));
        search.type('trio');
        void search.more('track');
        expect(calls.length).toBe(1);
    });

    it('fechar o aviso apaga o erro', async () => {
        search.type('lia');
        timers.fire(SEARCH_DELAY_MS);
        await call(0).fail('Sem conexão com o Spotify.');
        search.dismissError();
        expect(search.error).toBeNull();
    });
});
