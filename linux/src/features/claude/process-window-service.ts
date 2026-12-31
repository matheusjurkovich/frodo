import type Meta from 'gi://Meta';
import {parentPid} from './claude-sessions.js';
import {readTextFileSync} from '../../shared/files.js';

function readStat(pid: number): string {
    return readTextFileSync(`/proc/${pid}/stat`) ?? '';
}

export function processWindow(pid: number): Meta.Window | null {
    const windows = global.display.list_all_windows();
    for (let current: number | null = pid; current !== null && current > 1; current = parentPid(readStat(current))) {
        const window = windows.find(candidate => (candidate.get_pid() as number) === current);
        if (window) return window;
    }
    return null;
}
