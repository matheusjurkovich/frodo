import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Shell from 'gi://Shell';
import {Disposables} from '../../shared/disposables.js';
import {Emitter} from '../../shared/emitter.js';
import {listDirectory, readTextFile} from '../../shared/files.js';
import {appScope, appSliceDirectory, processNames, sameExecutable, trayBusName} from './background-apps.js';
import {
    MAX_LINK_HOPS,
    MONITOR_INTERFACE,
    MONITOR_NAME,
    MONITOR_PATH,
    PROPERTIES_INTERFACE,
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
    readonly #executables = new Map<Shell.App, string | null>();
    readonly #twins = new Map<Shell.App, Shell.App | null>();
    #pids = new Map<Shell.App, number[]>();
    #run = 0;
    #destroyed = false;

    constructor(bus = Gio.DBus.session) {
        super();
        this.#bus = bus;
        const sync = (): void => {
            this.refresh();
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
        return [...this.#pids.keys()];
    }

    refresh(): void {
        void this.#sync();
    }

    async quit(app: Shell.App): Promise<void> {
        try {
            await app.activate_action('quit', null, 0, -1, null);
            return;
        } catch {
            const pids = this.#pids.get(app) ?? [];
            const command =
                pids.length > 0 ? ['kill', '-TERM', ...pids.map(String)] : ['flatpak', 'kill', app.get_id().replace(/\.desktop$/, '')];
            Gio.Subprocess.new(command, Gio.SubprocessFlags.STDERR_SILENCE);
        }
    }

    async #sync(): Promise<void> {
        const run = ++this.#run;
        const names = new Map<string, Shell.App | null>();
        const [scoped, tray, portal] = await Promise.all([this.#scopeApps(names), this.#trayApps(names), this.#portalApps()]);
        if (this.#destroyed || run !== this.#run) return;
        const found = new Map<Shell.App, Set<number>>();
        for (const app of portal) found.set(app, found.get(app) ?? new Set());
        for (const [app, pid] of [...scoped, ...tray]) found.set(app, (found.get(app) ?? new Set()).add(pid));
        const next = new Map(
            [...found]
                .map(([app, pids]): [Shell.App, number[]] => [app, [...pids].sort((a, b) => a - b)])
                .sort(([a], [b]) => a.get_name().localeCompare(b.get_name())),
        );
        const key = (pids: Map<Shell.App, number[]>): string =>
            [...pids].map(([app, list]) => `${app.get_id()}:${list.join(',')}`).join(';');
        const changed = key(next) !== key(this.#pids);
        this.#pids = next;
        if (changed) this.emit('changed');
    }

    async #scopeApps(names: Map<string, Shell.App | null>): Promise<[Shell.App, number][]> {
        const directory = appSliceDirectory((await readTextFile('/proc/self/cgroup')) ?? '');
        if (directory === null) return [];
        const units = await listDirectory(directory, 'standard::name').catch(() => []);
        const found = await Promise.all(units.map(unit => this.#scopeProcesses(directory, unit.get_name(), names)));
        return found.flat();
    }

    async #scopeProcesses(directory: string, unit: string, names: Map<string, Shell.App | null>): Promise<[Shell.App, number][]> {
        const scope = appScope(`0::/${unit}`);
        if (scope === null) return [];
        const scoped = this.#shown(this.#system.lookup_app(`${scope.appId}.desktop`));
        const pids = ((await readTextFile(`${directory}/${unit}/cgroup.procs`)) ?? '')
            .split('\n')
            .map(Number)
            .filter(pid => pid > 0);
        const apps = await Promise.all(pids.map(pid => this.#appOfProcess(pid, scoped, names)));
        return pids.flatMap((pid, index) => {
            const app = apps[index];
            return app ? [[app, pid] as [Shell.App, number]] : [];
        });
    }

    async #trayApps(names: Map<string, Shell.App | null>): Promise<[Shell.App, number][]> {
        const reply = await this.#property(WATCHER_NAME, WATCHER_PATH, WATCHER_INTERFACE, 'RegisteredStatusNotifierItems');
        const items = reply?.recursiveUnpack() ?? [];
        const buses = [...new Set((Array.isArray(items) ? items : []).filter(item => typeof item === 'string').map(trayBusName))];
        const found = await Promise.all(
            buses.map(async (bus): Promise<[Shell.App, number] | null> => {
                const pid = await this.#pidOf(bus);
                if (pid === null) return null;
                const scope = appScope((await readTextFile(`/proc/${String(pid)}/cgroup`)) ?? '');
                const scoped = scope ? this.#shown(this.#system.lookup_app(`${scope.appId}.desktop`)) : null;
                const app = await this.#appOfProcess(pid, scoped, names);
                return app ? [app, pid] : null;
            }),
        );
        return found.filter(entry => entry !== null);
    }

    async #portalApps(): Promise<Shell.App[]> {
        const reply = await this.#property(MONITOR_NAME, MONITOR_PATH, MONITOR_INTERFACE, 'BackgroundApps');
        const entries = reply?.recursiveUnpack() ?? [];
        return (Array.isArray(entries) ? entries : []).flatMap((entry: unknown) => {
            const appId: unknown = entry && typeof entry === 'object' ? Reflect.get(entry, 'app_id') : null;
            const app = typeof appId === 'string' ? this.#visible(this.#system.lookup_app(`${appId}.desktop`)) : null;
            return app ? [app] : [];
        });
    }

    async #appOfProcess(pid: number, scoped: Shell.App | null, names: Map<string, Shell.App | null>): Promise<Shell.App | null> {
        const proc = `/proc/${String(pid)}`;
        const exe = this.#readLink(`${proc}/exe`);
        if (scoped && sameExecutable(exe, this.#executable(scoped), this.#info(scoped)?.get_executable() ?? '')) return scoped;
        for (const name of processNames((await readTextFile(`${proc}/comm`)) ?? '', exe)) {
            if (!names.has(name)) names.set(name, this.#appNamed(name));
            const app = names.get(name);
            if (app) return app;
        }
        return null;
    }

    #appNamed(name: string): Shell.App | null {
        const lookups: ((process: string) => Shell.App | null)[] = [
            process => this.#system.lookup_startup_wmclass(process),
            process => this.#system.lookup_desktop_wmclass(process),
            process => this.#system.lookup_heuristic_basename(process),
        ];
        for (const lookup of lookups) {
            const app = this.#visible(lookup(name));
            if (app) return app;
        }
        return null;
    }

    #shown(app: Shell.App | null): Shell.App | null {
        if (!app || this.#visible(app)) return app;
        if (!this.#twins.has(app)) {
            const executable = this.#executable(app);
            const twin =
                executable === null
                    ? null
                    : (this.#system
                          .get_installed()
                          .map(info => this.#visible(this.#system.lookup_app(info.get_id() ?? '')))
                          .find(other => other !== null && this.#executable(other) === executable) ?? null);
            this.#twins.set(app, twin);
        }
        return this.#twins.get(app) ?? null;
    }

    #visible(app: Shell.App | null): Shell.App | null {
        return app && this.#info(app)?.should_show() ? app : null;
    }

    #info(app: Shell.App): ReturnType<Shell.App['get_app_info']> | null {
        const info: ReturnType<Shell.App['get_app_info']> | null = app.get_app_info();
        return info;
    }

    #executable(app: Shell.App): string | null {
        if (this.#executables.has(app)) return this.#executables.get(app) ?? null;
        const command = this.#info(app)?.get_executable();
        let path = command ? GLib.find_program_in_path(command) : null;
        for (let hop = 0; path !== null && hop < MAX_LINK_HOPS; hop++) {
            const target = this.#readLink(path);
            if (target === '') break;
            path = GLib.path_is_absolute(target) ? target : GLib.build_filenamev([GLib.path_get_dirname(path), target]);
        }
        this.#executables.set(app, path);
        return path;
    }

    #readLink(path: string): string {
        try {
            return GLib.file_read_link(path);
        } catch {
            return '';
        }
    }

    async #pidOf(bus: string): Promise<number | null> {
        const reply = await this.#call(
            'org.freedesktop.DBus',
            '/org/freedesktop/DBus',
            'org.freedesktop.DBus',
            'GetConnectionUnixProcessID',
            new GLib.Variant('(s)', [bus]),
        );
        const pid: unknown = reply?.get_child_value(0).unpack();
        return typeof pid === 'number' ? pid : null;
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
