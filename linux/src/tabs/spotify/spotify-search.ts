import type {SearchResults, SpotifyKind} from '../../features/spotify/spotify.types.js';
import {Emitter} from '../../shared/emitter.js';
import {Timer} from '../../shared/timer.js';
import {MIN_QUERY, SEARCH_DELAY_MS} from './spotify-search.const.js';
import type {SearchSource} from './spotify-search.types.js';

export class SpotifySearch extends Emitter<{changed: []}> {
    readonly #source: SearchSource;
    readonly #timer = new Timer();
    #text = '';
    #query = '';
    #results: SearchResults | null = null;
    #error: string | null = null;
    #pending = false;
    #loadingMore = false;
    #run = 0;

    constructor(source: SearchSource) {
        super();
        this.#source = source;
    }

    get query(): string {
        return this.#query;
    }

    get results(): SearchResults | null {
        return this.#results;
    }

    get error(): string | null {
        return this.#error;
    }

    get pending(): boolean {
        return this.#pending;
    }

    get loadingMore(): boolean {
        return this.#loadingMore;
    }

    type(text: string): void {
        this.#text = text.trim();
        if (this.#text.length < MIN_QUERY) {
            this.#timer.stop();
            this.#source.cancelSearch();
            this.#run++;
            this.#query = '';
            this.#results = null;
            this.#error = null;
            this.#pending = false;
            this.emit('changed');
            return;
        }
        this.#pending = true;
        this.emit('changed');
        this.#timer.once(SEARCH_DELAY_MS, () => {
            void this.run();
        });
    }

    async run(): Promise<void> {
        this.#timer.stop();
        const query = this.#text;
        if (query.length < MIN_QUERY) return;
        const run = ++this.#run;
        this.#pending = true;
        this.emit('changed');
        try {
            const results = await this.#source.search(query);
            if (results === null || run !== this.#run) return;
            this.#query = query;
            this.#results = results;
            this.#error = null;
        } catch (error) {
            if (run !== this.#run) return;
            this.#error = error instanceof Error ? error.message : String(error);
        }
        this.#pending = this.#timer.active;
        this.emit('changed');
    }

    async more(kind: SpotifyKind): Promise<void> {
        const current = this.#results;
        if (current === null || this.#loadingMore || this.#pending) return;
        this.#loadingMore = true;
        this.emit('changed');
        try {
            const next = await this.#source.search(this.#query, current[kind].length);
            if (next !== null && this.#results === current) this.#results = {...current, [kind]: [...current[kind], ...next[kind]]};
        } catch (error) {
            if (this.#results === current) this.#error = error instanceof Error ? error.message : String(error);
        }
        this.#loadingMore = false;
        this.emit('changed');
    }

    dismissError(): void {
        this.#error = null;
        this.emit('changed');
    }

    destroy(): void {
        this.#timer.stop();
        this.clearListeners();
    }
}
