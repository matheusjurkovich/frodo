import type {SoloistArch} from './soloist.types.js';

export const SOLOIST_BUILDS = 'https://soloist-builds.spotifycdn.com';

export const ARCH_ALIASES: Record<string, SoloistArch> = {
    x86_64: 'x86_64',
    amd64: 'x86_64',
    aarch64: 'arm64',
    arm64: 'arm64',
    armv7l: 'arm32',
};

export const DEVICE_NAME = 'frodo';

export const INITIAL_VOLUME = 70;

export const WS_ADDRESS = '127.0.0.1:0';

export const BUILD_LIFETIME_DAYS = 90;

export const UPDATE_MARGIN_DAYS = 7;

export const EXPIRED_EXIT_CODE = 10;

export const EXIT_WINDOW_MS = 60_000;

export const EXIT_LIMIT = 2;

export const LOG_LINES = 20;

export const DAY_MS = 86_400_000;
