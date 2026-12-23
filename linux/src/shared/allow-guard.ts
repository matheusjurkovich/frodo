import {ALLOW_GUARD_MS} from './allow-guard.const.js';

export class AllowGuard {
    #places = '';
    #movedAt = 0;

    place(places: string, nowMs: number): void {
        if (places === this.#places) return;
        this.#places = places;
        this.#movedAt = nowMs;
    }

    rearm(nowMs: number): void {
        this.#movedAt = nowMs;
    }

    blocked(hoverOpenedAt: number | null, nowMs: number): boolean {
        return nowMs - Math.max(hoverOpenedAt ?? 0, this.#movedAt) < ALLOW_GUARD_MS;
    }
}
