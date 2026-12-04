import type {SpotifydArch} from './spotifyd.types.js';

export const SPOTIFYD_VERSION = 'v0.4.2';

export const SPOTIFYD_RELEASE = `https://github.com/Spotifyd/spotifyd/releases/download/${SPOTIFYD_VERSION}`;

export const SPOTIFYD_SHA512: Record<SpotifydArch, string> = {
    x86_64: 'a5872771a22c0dc4f7cb409cc1e47b09262a4d9939e4e8829592846d2dc93b722254b1e154efecf28a9c2309df5701b6ae6aa7c4862b8a89b34bf851268057b7',
    aarch64:
        'f93451e7e6537e4fad76c4cfb6e28f20da39c0c3614ee523cc8d6c98b4a913649598aed66bb2a032ab48b90a38970a2c0206eaec656721b131d3b28c4ac5112c',
};

export const ARCH_ALIASES: Record<string, SpotifydArch> = {
    x86_64: 'x86_64',
    amd64: 'x86_64',
    aarch64: 'aarch64',
    arm64: 'aarch64',
};

export const DEVICE_NAME = 'frodo';

export const INITIAL_VOLUME = 70;

export const EXIT_WINDOW_MS = 60_000;

export const EXIT_LIMIT = 2;

export const STDERR_LINES = 20;

export const MPRIS_PREFIX = 'org.mpris.MediaPlayer2.spotifyd.instance';

export const KEY_REFUSED_PATTERN = /audio key error|error audio key|unable to load key/i;

export const AUTH_URL_PATTERN = /https:\/\/accounts\.spotify\.com\/\S+/;
