import Gio from 'gi://Gio';
import UPower from 'gi://UPowerGlib';
import {loadInterfaceXML} from 'resource:///org/gnome/shell/misc/fileUtils.js';
import type {BatteryInfo} from './battery.types.js';
import {Emitter} from '../../shared/emitter.js';
import type {DisplayDevice, PowerSupply} from './battery-service.types.js';

const DisplayDeviceProxy = Gio.DBusProxy.makeProxyWrapper<DisplayDevice>(loadInterfaceXML('org.freedesktop.UPower.Device'));
const PowerSupplyProxy = Gio.DBusProxy.makeProxyWrapper<PowerSupply>(loadInterfaceXML('org.freedesktop.UPower'));

export class BatteryMonitor extends Emitter<{changed: []}> {
    readonly #cancellable = new Gio.Cancellable();
    #battery: BatteryInfo | null = null;
    #signalId = 0;
    #powerSignalId = 0;
    #deviceReady = false;
    readonly #proxy: DisplayDevice & Gio.DBusProxy;
    readonly #power: PowerSupply & Gio.DBusProxy;

    constructor(bus = Gio.DBus.system) {
        super();
        this.#proxy = DisplayDeviceProxy(
            bus,
            'org.freedesktop.UPower',
            '/org/freedesktop/UPower/devices/DisplayDevice',
            (_proxy, error) => {
                if (this.#cancellable.is_cancelled()) return;
                this.#deviceReady = true;
                if (!error)
                    this.#signalId = this.#proxy.connect('g-properties-changed', () => {
                        this.#sync();
                    });
                this.#sync();
            },
            this.#cancellable,
        );
        this.#power = PowerSupplyProxy(
            bus,
            'org.freedesktop.UPower',
            '/org/freedesktop/UPower',
            (_proxy, error) => {
                if (this.#cancellable.is_cancelled() || error) return;
                this.#powerSignalId = this.#power.connect('g-properties-changed', () => {
                    if (this.#deviceReady) this.#sync();
                });
                if (this.#deviceReady) this.#sync();
            },
            this.#cancellable,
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
                  plugged: this.#plugged(device.State),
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

    #plugged(state: UPower.DeviceState): boolean {
        const onBattery = this.#power.OnBattery;
        if (typeof onBattery === 'boolean') return !onBattery;
        return state !== UPower.DeviceState.DISCHARGING && state !== UPower.DeviceState.EMPTY;
    }

    destroy(): void {
        this.#cancellable.cancel();
        if (this.#signalId) this.#proxy.disconnect(this.#signalId);
        if (this.#powerSignalId) this.#power.disconnect(this.#powerSignalId);
        this.clearListeners();
    }
}
