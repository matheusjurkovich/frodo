import type Meta from 'gi://Meta';
import {parentPid} from './claude-sessions.js';
import {readTextFile} from '../../shared/files.js';

export async function processLineage(pid: number): Promise<readonly number[]> {
    const lineage: number[] = [];
    for (let current: number | null = pid; current !== null && current > 1;) {
        lineage.push(current);
        current = parentPid((await readTextFile(`/proc/${current}/stat`)) ?? '');
    }
    return lineage;
}

export function lineageWindow(lineage: readonly number[]): Meta.Window | null {
    const windows = global.display.list_all_windows();
    for (const pid of lineage) {
        const window = windows.find(candidate => (candidate.get_pid() as number) === pid);
        if (window) return window;
    }
    return null;
}
