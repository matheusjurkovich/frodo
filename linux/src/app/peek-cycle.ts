import {Disposables} from '../shared/disposables.js';
import {nextPeek} from '../shared/peek.js';
import {Timer} from '../shared/timer.js';
import type {PeekCycleDependencies} from './peek-cycle.types.js';

export class PeekCycle {
    readonly #dependencies: PeekCycleDependencies;
    readonly #disposables = new Disposables();
    readonly #timer = this.#disposables.own(new Timer());
    #peeking = false;

    constructor(dependencies: PeekCycleDependencies) {
        this.#dependencies = dependencies;
    }

    get peeking(): boolean {
        return this.#peeking;
    }

    sync(): void {
        if (!this.#dependencies.active()) {
            this.#timer.stop();
            this.#end();
            return;
        }
        if (this.#peeking || this.#timer.active) return;
        const now = new Date();
        this.#timer.once(nextPeek(now, this.#dependencies.everyMinutes()).getTime() - now.getTime(), () => {
            this.#start();
        });
    }

    rearm(): void {
        if (!this.#peeking) this.#timer.stop();
        this.sync();
    }

    #start(): void {
        if (!this.#dependencies.canStart()) {
            this.sync();
            return;
        }
        const seconds = this.#dependencies.seconds();
        this.#peeking = true;
        this.#dependencies.start(seconds);
        this.#timer.once(seconds * 1000, () => {
            this.#end();
            this.sync();
        });
    }

    #end(): void {
        if (!this.#peeking) return;
        this.#peeking = false;
        this.#dependencies.end();
    }

    destroy(): void {
        this.#disposables.dispose();
    }
}
