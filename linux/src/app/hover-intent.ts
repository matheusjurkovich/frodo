import {Disposables} from '../shared/disposables.js';
import type {Disposer} from '../shared/disposables.types.js';
import {Timer} from '../shared/timer.js';
import {AUTO_CLOSE_MS, CLOSE_DELAY_MS, EDGE_GRACE_MS, OPEN_DELAY_MS} from './hover-intent.const.js';
import type {HoverIntentDependencies} from './hover-intent.types.js';

export class HoverIntent {
    readonly #dependencies: HoverIntentDependencies;
    readonly #disposables = new Disposables();
    readonly #openTimer = this.#disposables.own(new Timer());
    readonly #closeTimer = this.#disposables.own(new Timer());
    #holds = 0;

    constructor(dependencies: HoverIntentDependencies) {
        this.#dependencies = dependencies;
    }

    pillHover(hovered: boolean): void {
        const dependencies = this.#dependencies;
        if (dependencies.isOpen()) return;
        if (hovered && dependencies.openOnHover() && !dependencies.hasAction()) this.#openSoon();
        else this.#openTimer.stop();
    }

    tongueHover(hovered: boolean): void {
        const dependencies = this.#dependencies;
        if (dependencies.isOpen()) return;
        if (hovered && dependencies.openOnHover()) this.#openSoon();
        else this.#openTimer.stop();
    }

    edgeHit(): void {
        const dependencies = this.#dependencies;
        if (dependencies.isOpen() || dependencies.covered() || dependencies.hasAction() || !dependencies.openOnHover()) return;
        dependencies.open('hover');
        this.#closeTimer.once(EDGE_GRACE_MS, () => {
            if (!dependencies.panelHovered() && this.#holds === 0) dependencies.close();
        });
    }

    hold(): Disposer {
        let held = true;
        this.#holds++;
        this.syncPanel();
        return () => {
            if (!held) return;
            held = false;
            this.#holds--;
            this.syncPanel();
        };
    }

    syncPanel(): void {
        const dependencies = this.#dependencies;
        if (!dependencies.isOpen()) return;
        const typing = dependencies.openedBy() !== 'hover' && dependencies.keyboardInside();
        if (dependencies.panelHovered() || this.#holds > 0 || typing) this.#closeTimer.stop();
        else if (dependencies.openedBy() === 'hover')
            this.#closeTimer.once(CLOSE_DELAY_MS, () => {
                dependencies.close();
            });
        else if (dependencies.autoClose())
            this.#closeTimer.once(AUTO_CLOSE_MS, () => {
                dependencies.close();
            });
    }

    cancelOpen(): void {
        this.#openTimer.stop();
    }

    cancel(): void {
        this.#openTimer.stop();
        this.#closeTimer.stop();
    }

    destroy(): void {
        this.#disposables.dispose();
    }

    #openSoon(): void {
        this.#openTimer.once(OPEN_DELAY_MS, () => {
            this.#dependencies.open('hover');
        });
    }
}
