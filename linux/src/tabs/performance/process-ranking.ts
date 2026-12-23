import type {ProcessSample} from '../../features/system/performance-service.types.js';
import {topBy} from '../../features/system/performance.js';
import {GPU_FLOOR, SORT_VALUE, TOP} from './process-table.const.js';
import type {SortKey} from './process-table.types.js';

export function usesGpu(process: ProcessSample): boolean {
    return (process.gpu ?? 0) >= GPU_FLOOR;
}

export function topProcesses(processes: readonly ProcessSample[], sort: SortKey): ProcessSample[] {
    return topBy(sort === 'gpu' ? processes.filter(usesGpu) : processes, SORT_VALUE[sort], TOP);
}
