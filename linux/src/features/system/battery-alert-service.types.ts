import type {SystemState} from './system-state-service.js';

export type BatteryAlertSource = Pick<SystemState, 'on' | 'battery'>;
