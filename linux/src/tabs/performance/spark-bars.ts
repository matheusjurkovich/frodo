import {DIM_OPACITY, HISTORY_SLOTS, MIN_BAR_HEIGHT, RECENT_BARS, SPARK_HEIGHT} from './sparkline.const.js';

export function sparkBars(history: readonly number[]): {height: number; opacity: number}[] {
    const shown = history.slice(-HISTORY_SLOTS);
    const offset = HISTORY_SLOTS - shown.length;
    return Array.from({length: HISTORY_SLOTS}, (_, index) => {
        const value = shown[index - offset];
        if (value === undefined) return {height: MIN_BAR_HEIGHT, opacity: 0};
        return {
            height: Math.max(MIN_BAR_HEIGHT, Math.round(Math.min(1, value) * SPARK_HEIGHT)),
            opacity: index >= HISTORY_SLOTS - RECENT_BARS ? 255 : DIM_OPACITY,
        };
    });
}
