import Gio from 'gi://Gio';
import UPower from 'gi://UPowerGlib';
import {loadInterfaceXML} from 'resource:///org/gnome/shell/misc/fileUtils.js';
import type {BatteryInfo} from './battery.types.js';
import {Emitter} from '../../shared/emitter.js';
import type {DisplayDevice} from './battery-service.types.js';

const DisplayDeviceProxy = Gio.DBusProxy.makeProxyWrapper<DisplayDevice>(loadInterfaceXML('org.freedesktop.UPower.Device'));

export class BatteryMonitor extends Emitter<{changed: []}> {
    #battery: BatteryInfo | null = null;
    #signalId = 0;
    #destroyed = false;
    readonly #proxy: DisplayDevice & Gio.DBusProxy;

    constructor(bus = Gio.DBus.system) {
        super();
        this.#proxy = DisplayDeviceProxy(
            bus,
            'org.freedesktop.UPower',
            '/org/freedesktop/UPower/devices/DisplayDevice',
            (_proxy, error) => {
                if (this.#destroyed) return;
                if (!error)
                    this.#signalId = this.#proxy.connect('g-properties-changed', () => {
                        this.#sync();
                    });
                this.#sync();
            },
        );
    }

    get battery(): BatteryInfo | null {
        return this.#battery;
    }

    #sync(): void {
        const device = this.#proxy;
        const next = device.IsPresent
            ? {
                  percent: Math.round(device.Percentage),
                  charging: device.State === UPower.DeviceState.CHARGING,
                  full: device.State === UPower.DeviceState.FULLY_CHARGED,
                  plugged: device.State !== UPower.DeviceState.DISCHARGING && device.State !== UPower.DeviceState.EMPTY,
              }
            : null;
        const before = this.#battery;
        if (
            before !== null &&
            next !== null &&
            before.percent === next.percent &&
            before.charging === next.charging &&
            before.full === next.full &&
            before.plugged === next.plugged
        )
            return;
        this.#battery = next;
        this.emit('changed');
    }

    destroy(): void {
        this.#destroyed = true;
        if (this.#signalId) this.#proxy.disconnect(this.#signalId);
        this.clearListeners();
    }
}
