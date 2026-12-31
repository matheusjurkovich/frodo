import {CRITICAL_BATTERY_PERCENT, LOW_BATTERY_PERCENT, NEARLY_FULL_PERCENT} from './battery.const.js';
import type {BatteryAlertLevel, BatteryAlertResult, BatteryInfo} from './battery.types.js';
import {t} from '../../shared/i18n/i18n.js';

export function batteryAlert(previous: BatteryAlertLevel, {percent, charging, full, plugged}: BatteryInfo): BatteryAlertResult {
    if (full || (charging && percent >= 100))
        return {level: 'full', notice: previous === 'full' ? null : [t.system.batteryFull, t.system.batteryFullHint]};
    if (previous === 'full' && plugged) return {level: 'full', notice: null};
    if (charging) return {level: 'none', notice: null};
    if (percent <= CRITICAL_BATTERY_PERCENT)
        return {
            level: 'critical',
            notice: previous === 'critical' ? null : [t.system.batteryCritical, t.system.batteryCriticalHint(percent)],
        };
    if (percent <= LOW_BATTERY_PERCENT)
        return previous === 'low' || previous === 'critical'
            ? {level: previous, notice: null}
            : {level: 'low', notice: [t.system.batteryLow, t.system.batteryLeft(percent)]};
    return {level: 'none', notice: null};
}

export function initialBatteryLevel({percent, plugged}: BatteryInfo): BatteryAlertLevel {
    return plugged && percent >= NEARLY_FULL_PERCENT ? 'full' : 'none';
}
