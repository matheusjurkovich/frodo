import type {ProcessSample} from '../../features/system/performance-service.types.js';
import {topProcesses, usesGpu} from './process-ranking.js';

function sample(pid: number, extra: Partial<ProcessSample> = {}): ProcessSample {
    return {pid, name: `p${pid}`, cpu: 0, ramBytes: 0, gpu: null, protected: false, ...extra};
}

describe('ranking de processos', () => {
    it('ordena pelo recurso escolhido e fica com os cinco primeiros', () => {
        const processes = [1, 2, 3, 4, 5, 6].map(pid => sample(pid, {cpu: pid / 10, ramBytes: 100 - pid}));
        expect(topProcesses(processes, 'cpu').map(process => process.pid)).toEqual([6, 5, 4, 3, 2]);
        expect(topProcesses(processes, 'ram').map(process => process.pid)).toEqual([1, 2, 3, 4, 5]);
    });

    it('por gpu, lista só quem está usando a gpu', () => {
        const processes = [sample(1), sample(2, {gpu: 0}), sample(3, {gpu: 0.02}), sample(4, {gpu: 0.004}), sample(5, {gpu: 0.3})];
        expect(topProcesses(processes, 'gpu').map(process => process.pid)).toEqual([5, 3]);
        expect(topProcesses([sample(1), sample(2, {gpu: 0})], 'gpu')).toEqual([]);
    });

    it('trata uso que arredonda para 0% como fora da gpu', () => {
        expect(usesGpu(sample(1, {gpu: 0.005}))).toBe(true);
        expect(usesGpu(sample(1, {gpu: 0.0049}))).toBe(false);
        expect(usesGpu(sample(1))).toBe(false);
    });
});
