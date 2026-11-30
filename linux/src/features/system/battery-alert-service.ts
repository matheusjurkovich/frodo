import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {batteryAlert} from './battery.js';
import type {BatteryAlertLevel} from './battery.types.js';
import type {BatteryAlertSource} from './battery-alert-service.types.js';

export class BatteryAlert {
    readonly #state: BatteryAlertSource;
    readonly #off: () => void;
    #level: BatteryAlertLevel | null = null;

    constructor(state: BatteryAlertSource) {
        this.#state = state;
        this.#off = state.on('battery', () => {
            this.#check();
        });
        this.#check();
    }

    #check(): void {
        const battery = this.#state.battery;
        if (!battery) return;
        const alert = batteryAlert(this.#level ?? 'none', battery);
        if (alert.notice && (this.#level !== null || alert.level !== 'full')) Main.notify(...alert.notice);
        this.#level = alert.level;
    }

    destroy(): void {
        this.#off();
    }
}
