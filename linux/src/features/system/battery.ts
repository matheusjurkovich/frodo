import {CRITICAL_BATTERY_PERCENT, LOW_BATTERY_PERCENT, NEARLY_FULL_PERCENT} from './battery.const.js';
import type {BatteryAlertLevel, BatteryAlertResult, BatteryInfo} from './battery.types.js';

export function batteryAlert(previous: BatteryAlertLevel, {percent, charging, full, plugged}: BatteryInfo): BatteryAlertResult {
    if (full || (charging && percent >= 100))
        return {level: 'full', notice: previous === 'full' ? null : ['Bateria carregada', 'Pode tirar da tomada.']};
    if (previous === 'full' && plugged) return {level: 'full', notice: null};
    if (charging) return {level: 'none', notice: null};
    if (percent <= CRITICAL_BATTERY_PERCENT)
        return {
            level: 'critical',
            notice: previous === 'critical' ? null : ['Bateria crítica', `${String(percent)}% restantes. Ligue na tomada agora.`],
        };
    if (percent <= LOW_BATTERY_PERCENT)
        return previous === 'low' || previous === 'critical'
            ? {level: previous, notice: null}
            : {level: 'low', notice: ['Bateria fraca', `${String(percent)}% restantes.`]};
    return {level: 'none', notice: null};
}

export function initialBatteryLevel({percent, plugged}: BatteryInfo): BatteryAlertLevel {
    return plugged && percent >= NEARLY_FULL_PERCENT ? 'full' : 'none';
}
