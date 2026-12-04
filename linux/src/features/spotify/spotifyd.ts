import {
    ARCH_ALIASES,
    AUTH_URL_PATTERN,
    DEVICE_NAME,
    EXIT_LIMIT,
    EXIT_WINDOW_MS,
    INITIAL_VOLUME,
    KEY_REFUSED_PATTERN,
    MPRIS_PREFIX,
    SPOTIFYD_RELEASE,
    SPOTIFYD_SHA512,
    STDERR_LINES,
} from './spotifyd.const.js';
import type {ExitRecord, SpotifydAsset} from './spotifyd.types.js';

export function assetFor(machine: string): SpotifydAsset | null {
    const arch = ARCH_ALIASES[machine.trim().toLowerCase()];
    if (arch === undefined) return null;
    return {arch, url: `${SPOTIFYD_RELEASE}/spotifyd-linux-${arch}-full.tar.gz`, sha512: SPOTIFYD_SHA512[arch]};
}

export function sha512Matches(actual: string, expected: string): boolean {
    const clean = actual.trim().toLowerCase();
    return /^[0-9a-f]{128}$/.test(clean) && clean === expected.toLowerCase();
}

export function runArgs(binary: string, cacheDir: string): string[] {
    return [
        binary,
        '--no-daemon',
        '--cache-path',
        cacheDir,
        '--device-name',
        DEVICE_NAME,
        '--device-type',
        'computer',
        '--disable-discovery',
        '--use-mpris',
        '--backend',
        'pulseaudio',
        '--initial-volume',
        String(INITIAL_VOLUME),
    ];
}

export function authenticateArgs(binary: string, cacheDir: string): string[] {
    return [binary, 'authenticate', '--cache-path', cacheDir];
}

export function authUrl(line: string): string | null {
    return AUTH_URL_PATTERN.exec(line)?.[0] ?? null;
}

export function isKeyRefused(line: string): boolean {
    return KEY_REFUSED_PATTERN.test(line);
}

export function mprisName(pid: string): string {
    return `${MPRIS_PREFIX}${pid}`;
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
    return [...lines, clean].slice(-STDERR_LINES);
}
