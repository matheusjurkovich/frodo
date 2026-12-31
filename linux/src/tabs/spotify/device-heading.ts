import type {DeviceHeading} from './device-heading.types.js';
import {t} from '../../shared/i18n/i18n.js';

export function deviceHeading(active: string | null, localName: string, localReady: boolean): DeviceHeading {
    if (active !== null) return {title: t.spotify.playingOn, name: active === localName ? t.spotify.thisComputer : active};
    return localReady
        ? {title: t.spotify.willPlayOn, name: t.spotify.thisComputer}
        : {title: t.spotify.playOn, name: t.spotify.chooseDevice};
}
