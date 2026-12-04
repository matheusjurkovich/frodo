import {
    ARCH_ALIASES,
    BUILD_LIFETIME_DAYS,
    DAY_MS,
    DEVICE_NAME,
    EXIT_LIMIT,
    EXIT_WINDOW_MS,
    INITIAL_VOLUME,
    LOG_LINES,
    SOLOIST_BUILDS,
    UPDATE_MARGIN_DAYS,
    WS_ADDRESS,
} from './soloist.const.js';
import type {ExitRecord, SoloistCommand, SoloistEvent} from './soloist.types.js';

export function assetUrl(machine: string): string | null {
    const arch = ARCH_ALIASES[machine.trim().toLowerCase()];
    return arch === undefined ? null : `${SOLOIST_BUILDS}/soloist_release_${arch}.tar.gz`;
}

export function runArgs(binary: string, dataDir: string, cacheDir: string): string[] {
    return [binary, '-n', DEVICE_NAME, '-D', dataDir, '-C', cacheDir, '-i', String(INITIAL_VOLUME), '--ws', WS_ADDRESS];
}

export function setupKeyArgs(binary: string, dataDir: string): string[] {
    return [binary, 'setup-api-key', '--data-dir', dataDir];
}

export function buildDate(version: string): number | null {
    const match = /\((\d{4})(\d{2})(\d{2})\)/.exec(version);
    if (match === null) return null;
    const [, year, month, day] = match;
    return Date.UTC(Number(year), Number(month) - 1, Number(day));
}

export function needsUpdate(version: string | null, now: number): boolean {
    const built = version === null ? null : buildDate(version);
    if (built === null) return false;
    return now >= built + (BUILD_LIFETIME_DAYS - UPDATE_MARGIN_DAYS) * DAY_MS;
}

export function lineEvent(line: string): SoloistEvent | null {
    if (line.includes('waiting for login')) return 'waiting';
    if (line.includes('logged in as ')) return 'logged-in';
    if (/(?:^|: )playing spotify:/.test(line)) return 'playing';
    if (/(?:^|: )paused spotify:/.test(line)) return 'paused';
    return null;
}

export function hasSession(userEntries: readonly string[]): boolean {
    return userEntries.some(entry => entry.endsWith('-user'));
}

export function idleExpired(lastActiveMs: number, now: number, minutes: number): boolean {
    return now - lastActiveMs >= minutes * 60_000;
}

export function recentExits(exits: readonly number[], now: number): number[] {
    return exits.filter(at => now - at < EXIT_WINDOW_MS);
}

export function recordExit(exits: readonly number[], now: number): ExitRecord {
    const recent = [...recentExits(exits, now), now];
    return {exits: recent, giveUp: recent.length >= EXIT_LIMIT};
}

export function keepLines(lines: readonly string[], line: string): string[] {
    const clean = line.trimEnd();
    if (clean === '') return [...lines];
    return [...lines, clean].slice(-LOG_LINES);
}

function message(command: string, fields: Record<string, unknown> = {}): string {
    return JSON.stringify({type: 'command', command, ...fields});
}

export function controlMessages(command: SoloistCommand): string[] {
    switch (command.kind) {
        case 'pause':
            return [message('pause')];
        case 'resume':
            return [message('play')];
        case 'next':
            return [message('skip_next')];
        case 'previous':
            return [message('skip_prev')];
        case 'volume':
            return [message('set_volume', {volume: Math.round(Math.min(100, Math.max(0, command.volume)))})];
        case 'shuffle':
            return [message('set_shuffle', {enabled: command.on})];
        case 'repeat':
            return command.mode === 'track'
                ? [message('set_repeat_context', {enabled: false}), message('set_repeat_track', {enabled: true})]
                : [message('set_repeat_track', {enabled: false}), message('set_repeat_context', {enabled: command.mode === 'context'})];
    }
}
