export interface BatteryInfo {
    readonly percent: number;
    readonly charging: boolean;
    readonly full: boolean;
    readonly plugged: boolean;
}

export type BatteryAlertLevel = 'none' | 'low' | 'critical' | 'full';

export interface BatteryAlertResult {
    readonly level: BatteryAlertLevel;
    readonly notice: readonly [title: string, body: string] | null;
}
