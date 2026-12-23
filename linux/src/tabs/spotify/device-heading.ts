import type {DeviceHeading} from './device-heading.types.js';
import {LOCAL_NAME} from './spotify-page.const.js';

export function deviceHeading(active: string | null, localName: string, localReady: boolean): DeviceHeading {
    if (active !== null) return {title: 'Tocando em', name: active === localName ? LOCAL_NAME : active};
    return localReady ? {title: 'Vai tocar em', name: LOCAL_NAME} : {title: 'Tocar em', name: 'Escolha um dispositivo'};
}
