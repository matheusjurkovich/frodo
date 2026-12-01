import {SCOPE_PATTERN, SHARED_BIN_DIRECTORIES} from './background-apps.const.js';
import type {AppScope} from './background-apps.types.js';

export function trayBusName(item: string): string {
    const end = item.search(/[@/]/);
    return end < 0 ? item : item.slice(0, end);
}

export function appScope(cgroup: string): AppScope | null {
    const line = cgroup.split('\n').find(entry => entry.startsWith('0::'));
    const unit = line?.split('/').pop()?.trim() ?? '';
    const match = SCOPE_PATTERN.exec(unit);
    const appId = match?.[1]?.replace(/\\x2d/g, '-');
    return appId ? {appId, unit} : null;
}

export function processNames(comm: string, exe: string): string[] {
    const names = [comm.trim(), exe.split('/').pop()?.trim() ?? ''].filter(name => name !== '');
    return [...new Set(names)];
}

export function appSliceDirectory(selfCgroup: string): string | null {
    const path = selfCgroup
        .split('\n')
        .find(entry => entry.startsWith('0::'))
        ?.slice(3);
    const end = path?.indexOf('.service/') ?? -1;
    return path && end >= 0 ? `/sys/fs/cgroup${path.slice(0, end + '.service/'.length)}app.slice` : null;
}

export function sameExecutable(exe: string, wanted: string | null, executable: string): boolean {
    if (exe === '') return false;
    if (wanted !== null && exe === wanted) return true;
    const base = (path: string): string => (path.split('/').pop() ?? '').toLowerCase();
    if (base(executable) !== '' && base(exe) === base(executable)) return true;
    const folder = (path: string): string => path.slice(0, path.lastIndexOf('/'));
    return wanted !== null && folder(wanted) !== '' && folder(exe) === folder(wanted) && !SHARED_BIN_DIRECTORIES.has(folder(wanted));
}
