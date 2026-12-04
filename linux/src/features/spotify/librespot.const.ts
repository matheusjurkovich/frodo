import type {LibrespotArch} from './librespot.types.js';

export const LIBRESPOT_VERSION = 'v0.10.7';

export const LIBRESPOT_RELEASE = `https://github.com/devgianlu/go-librespot/releases/download/${LIBRESPOT_VERSION}`;

export const LIBRESPOT_SHA256: Record<LibrespotArch, string> = {
    x86_64: '0712061edc269e935492c109c215c83d2998a240775789cb77d2a803f05fd816',
    arm64: '1959a87033c5d8ff012e6f8acd1ca1994234104455d9796b688c8d2193e7f28b',
};

export const ARCH_ALIASES: Record<string, LibrespotArch> = {
    x86_64: 'x86_64',
    amd64: 'x86_64',
    aarch64: 'arm64',
    arm64: 'arm64',
};

export const DEVICE_NAME = 'frodo';

export const INITIAL_VOLUME = 70;

export const EXIT_WINDOW_MS = 60_000;

export const EXIT_LIMIT = 2;

export const STDERR_LINES = 20;

export const KEY_REFUSED_LIMIT = 3;

export const MPRIS_NAME = 'org.mpris.MediaPlayer2.go-librespot';

export const KEY_REFUSED_PATTERN = /failed retrieving (audio|aes) key/i;

export const AUTH_URL_PATTERN = /https:\/\/(?:www\.)?spotify\.com\/pair\S*/;
