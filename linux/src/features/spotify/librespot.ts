import {isObject, text} from '../../shared/json.js';
import {
    ARCH_ALIASES,
    AUTH_URL_PATTERN,
    DEVICE_NAME,
    EXIT_LIMIT,
    EXIT_WINDOW_MS,
    INITIAL_VOLUME,
    KEY_REFUSED_PATTERN,
    LIBRESPOT_RELEASE,
    LIBRESPOT_SHA256,
    STDERR_LINES,
} from './librespot.const.js';
import type {ExitRecord, LibrespotAsset} from './librespot.types.js';

export function assetFor(machine: string): LibrespotAsset | null {
    const arch = ARCH_ALIASES[machine.trim().toLowerCase()];
    if (arch === undefined) return null;
    return {arch, url: `${LIBRESPOT_RELEASE}/go-librespot_linux_${arch}.tar.gz`, sha256: LIBRESPOT_SHA256[arch]};
}

export function sha256Matches(actual: string, expected: string): boolean {
    const clean = actual.trim().toLowerCase();
    return /^[0-9a-f]{64}$/.test(clean) && clean === expected.toLowerCase();
}

export function runArgs(binary: string, configDir: string): string[] {
    const overrides = [
        `device_name=${DEVICE_NAME}`,
        'device_type=computer',
        'audio_backend=pulseaudio',
        'zeroconf_enabled=false',
        'credentials.type=device_auth',
        'mpris_enabled=true',
        `initial_volume=${String(INITIAL_VOLUME)}`,
    ];
    return [binary, '--config_dir', configDir, ...overrides.flatMap(value => ['-c', value])];
}

export function authUrl(line: string): string | null {
    return AUTH_URL_PATTERN.exec(line)?.[0] ?? null;
}

export function isKeyRefused(line: string): boolean {
    return KEY_REFUSED_PATTERN.test(line);
}

export function hasStoredCredentials(stateJson: string): boolean {
    try {
        const state: unknown = JSON.parse(stateJson);
        return isObject(state) && isObject(state.credentials) && text(state.credentials.username) !== null;
    } catch {
        return false;
    }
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
