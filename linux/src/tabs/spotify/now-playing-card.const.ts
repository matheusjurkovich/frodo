import type {RepeatMode} from '../../features/spotify/spotify.types.js';

export const NEXT_REPEAT: Record<RepeatMode, RepeatMode> = {off: 'context', context: 'track', track: 'off'};

export const REPEAT_NAMES: Record<RepeatMode, string> = {
    off: 'Repetir: desligado',
    context: 'Repetir: tudo',
    track: 'Repetir: esta faixa',
};
