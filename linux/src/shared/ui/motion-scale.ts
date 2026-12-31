import type Gio from 'gi://Gio';
import St from 'gi://St';
import {REDUCED_MOTION_KEY} from '../desktop-interface.const.js';

let accessibility: Gio.Settings | null = null;

export function setMotionSettings(settings: Gio.Settings | null): void {
    accessibility = settings;
}

function motionReduced(): boolean {
    return accessibility?.get_string(REDUCED_MOTION_KEY) === 'reduce';
}

export function motionScale(): number {
    const {enable_animations: enabled, slow_down_factor: slowDown} = St.Settings.get();
    return enabled && !motionReduced() ? slowDown : 0;
}

export function paced<T extends {duration?: number; delay?: number}>(params: T): T {
    return motionReduced() ? {...params, duration: 0, delay: 0} : params;
}
