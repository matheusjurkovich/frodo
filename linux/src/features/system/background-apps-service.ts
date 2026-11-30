import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Shell from 'gi://Shell';
import {Disposables} from '../../shared/disposables.js';
import {Emitter} from '../../shared/emitter.js';
import {readTextFile} from '../../shared/files.js';
import {appScope, trayBusName} from './background-apps.js';
import {
    MONITOR_INTERFACE,
    MONITOR_NAME,
    MONITOR_PATH,
    PROPERTIES_INTERFACE,
    SYSTEMD_INTERFACE,
    SYSTEMD_NAME,
    SYSTEMD_PATH,
    WATCHER_INTERFACE,
    WATCHER_NAME,
    WATCHER_PATH,
} from './background-apps-service.const.js';

Gio._promisify(Gio.DBusConnection.prototype, 'call', 'call_finish');
Gio._promisify(Shell.App.prototype, 'activate_action', 'activate_action_finish');

export class BackgroundApps extends Emitter<{changed: []}> {
    readonly #bus: Gio.DBusConnection;
    readonly #system = Shell.AppSystem.get_default();
    readonly #disposables = new Disposables();
    #units = new Map<Shell.App, string | null>();
    #run = 0;
    #destroyed = false;

    constructor(bus = Gio.DBus.session) {
        super();
        this.#bus = bus;
        const sync = (): void => {
            void this.#sync();
        };
        for (const [sender, iface, path] of [
            [WATCHER_NAME, WATCHER_INTERFACE, WATCHER_PATH],
            [WATCHER_NAME, PROPERTIES_INTERFACE, WATCHER_PATH],
            [MONITOR_NAME, PROPERTIES_INTERFACE, MONITOR_PATH],
        ] as const) {
            const id = bus.signal_subscribe(sender, iface, null, path, null, Gio.DBusSignalFlags.NONE, sync);
            this.#disposables.add(() => {
                bus.signal_unsubscribe(id);
            });
        }
        const id = Gio.bus_watch_name_on_connection(bus, WATCHER_NAME, Gio.BusNameWatcherFlags.NONE, sync, sync);
        this.#disposables.add(() => {
            Gio.bus_unwatch_name(id);
        });
        sync();
    }

    get apps(): Shell.App[] {
        return [...this.#units.keys()];
    }

    async quit(app: Shell.App): Promise<void> {
        try {
            await app.activate_action('quit', null, 0, -1, null);
            return;
        } catch {
            const unit = this.#units.get(app);
            if (unit)
                await this.#call(SYSTEMD_NAME, SYSTEMD_PATH, SYSTEMD_INTERFACE, 'StopUnit', new GLib.Variant('(ss)', [unit, 'replace']));
            else Gio.Subprocess.new(['flatpak', 'kill', app.get_id().replace(/\.desktop$/, '')], Gio.SubprocessFlags.STDERR_SILENCE);
        }
    }

    async #sync(): Promise<void> {
        const run = ++this.#run;
        const [tray, portal] = await Promise.all([this.#trayUnits(), this.#portalApps()]);
        if (this.#destroyed || run !== this.#run) return;
        const units = new Map<Shell.App, string | null>();
        for (const app of portal) units.set(app, null);
        for (const [app, unit] of tray) units.set(app, unit);
        const sorted = new Map([...units].sort(([a], [b]) => a.get_name().localeCompare(b.get_name())));
        const before = [...this.#units];
        const after = [...sorted];
        this.#units = sorted;
        if (before.length !== after.length || before.some(([app, unit], index) => after[index]?.[0] !== app || after[index][1] !== unit))
            this.emit('changed');
    }

    async #trayUnits(): Promise<Map<Shell.App, string>> {
        const reply = await this.#property(WATCHER_NAME, WATCHER_PATH, WATCHER_INTERFACE, 'RegisteredStatusNotifierItems');
        const items = reply?.recursiveUnpack() ?? [];
        const names = [...new Set((Array.isArray(items) ? items : []).filter(item => typeof item === 'string').map(trayBusName))];
        const found = await Promise.all(names.map(name => this.#appOfBusName(name)));
        return new Map(found.filter(entry => entry !== null));
    }

    async #appOfBusName(name: string): Promise<[Shell.App, string] | null> {
        const reply = await this.#call(
            'org.freedesktop.DBus',
            '/org/freedesktop/DBus',
            'org.freedesktop.DBus',
            'GetConnectionUnixProcessID',
            new GLib.Variant('(s)', [name]),
        );
        const pid: unknown = reply?.get_child_value(0).unpack();
        if (typeof pid !== 'number') return null;
        const scope = appScope((await readTextFile(`/proc/${String(pid)}/cgroup`)) ?? '');
        const app = scope ? this.#system.lookup_app(`${scope.appId}.desktop`) : null;
        return app && scope ? [app, scope.unit] : null;
    }

    async #portalApps(): Promise<Shell.App[]> {
        const reply = await this.#property(MONITOR_NAME, MONITOR_PATH, MONITOR_INTERFACE, 'BackgroundApps');
        const entries = reply?.recursiveUnpack() ?? [];
        return (Array.isArray(entries) ? entries : []).flatMap((entry: unknown) => {
            const appId: unknown = entry && typeof entry === 'object' ? Reflect.get(entry, 'app_id') : null;
            const app = typeof appId === 'string' ? this.#system.lookup_app(`${appId}.desktop`) : null;
            return app ? [app] : [];
        });
    }

    async #property(name: string, path: string, iface: string, property: string): Promise<GLib.Variant | null> {
        const reply = await this.#call(name, path, PROPERTIES_INTERFACE, 'Get', new GLib.Variant('(ss)', [iface, property]));
        return reply ? (reply.get_child_value(0).get_variant() as GLib.Variant | null) : null;
    }

    async #call(name: string, path: string, iface: string, method: string, parameters: GLib.Variant): Promise<GLib.Variant | null> {
        try {
            return await this.#bus.call(name, path, iface, method, parameters, null, Gio.DBusCallFlags.NO_AUTO_START, -1, null);
        } catch {
            return null;
        }
    }

    destroy(): void {
        this.#destroyed = true;
        this.#disposables.dispose();
        this.clearListeners();
    }
}
