import {DIM_OPACITY, HISTORY_SLOTS, MIN_BAR_HEIGHT, SPARK_HEIGHT} from './sparkline.const.js';
import {sparkBars} from './spark-bars.js';

describe('barras do histórico', () => {
    it('esconde as posições que ainda não têm leitura', () => {
        const bars = sparkBars([0.5]);
        expect(bars.length).toBe(HISTORY_SLOTS);
        expect(bars.slice(0, -1).every(bar => bar.opacity === 0)).toBe(true);
        expect(bars.at(-1)).toEqual({height: SPARK_HEIGHT / 2, opacity: 255});
    });

    it('mantém o traço mínimo na leitura de 0% e limita a de 100%', () => {
        expect(sparkBars([0, 1.4]).slice(-2)).toEqual([
            {height: MIN_BAR_HEIGHT, opacity: 255},
            {height: SPARK_HEIGHT, opacity: 255},
        ]);
    });

    it('destaca só as três leituras mais recentes', () => {
        const bars = sparkBars(Array<number>(HISTORY_SLOTS + 5).fill(0.2));
        expect(bars.slice(0, -3).every(bar => bar.opacity === DIM_OPACITY)).toBe(true);
        expect(bars.slice(-3).every(bar => bar.opacity === 255)).toBe(true);
    });
});
