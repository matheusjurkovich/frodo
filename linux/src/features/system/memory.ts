import {fixedDecimal} from '../../shared/format.js';
import {MEMORY_REARM_PERCENT, HIGH_MEMORY_PERCENT} from './memory.const.js';
import type {MemoryInfo} from './memory.types.js';

export function parseMeminfo(text: string): MemoryInfo | null {
    const total = /^MemTotal:\s+(\d+)/m.exec(text)?.[1];
    const available = /^MemAvailable:\s+(\d+)/m.exec(text)?.[1];
    if (total === undefined || available === undefined) return null;
    const totalKb = Number(total);
    return {totalKb, usedKb: totalKb - Number(available)};
}

export function formatGb(kb: number): string {
    return `${fixedDecimal(kb / 1048576)} GB`;
}

export function formatRam(memory: MemoryInfo | null, percent: boolean): string {
    if (!memory) return '—';
    return percent ? `${usedPercent(memory)}%` : formatGb(memory.usedKb);
}

export function usedPercent(memory: MemoryInfo): number {
    return memory.totalKb > 0 ? Math.round((memory.usedKb / memory.totalKb) * 100) : 0;
}

export function memoryAlarm(percent: number, alarmed: boolean): boolean {
    return percent >= (alarmed ? MEMORY_REARM_PERCENT : HIGH_MEMORY_PERCENT);
}
