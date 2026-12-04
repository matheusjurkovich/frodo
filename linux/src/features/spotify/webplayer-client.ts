import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import Soup from 'gi://Soup?version=3.0';
import {PROFILE_SUBDIR} from './webplayer-client.const.js';
import type {WebPlayerChild, WebPlayerHost, WebPlayerServeHandlers} from './webplayer-client.types.js';
import {BROWSER_CANDIDATES} from './webplayer.const.js';
import {findBrowser} from './webplayer.js';

function respond(message: Soup.ServerMessage, status: number, type: string, body: string): void {
    message.set_status(status, null);
    message.get_response_headers().replace('Cache-Control', 'no-store');
    message.set_response(type, Soup.MemoryUse.COPY, body);
}

export class WebPlayerClient implements WebPlayerHost {
    readonly profileDir = GLib.build_filenamev([GLib.get_user_cache_dir(), ...PROFILE_SUBDIR]);
    #server: Soup.Server | null = null;

    browser(): string | null {
        return findBrowser(BROWSER_CANDIDATES, name => GLib.find_program_in_path(name));
    }

    serve(page: string, handlers: WebPlayerServeHandlers): string | null {
        this.stopServing();
        const secret = GLib.uuid_string_random();
        const prefix = `/${secret}/`;
        const server = new Soup.Server({});
        server.add_handler(`/${secret}`, (_server, message) => {
            const uri = message.get_uri();
            const path = uri.get_path();
            if (path === prefix) respond(message, 200, 'text/html; charset=utf-8', page);
            else if (path === `${prefix}token`) {
                const token = handlers.token();
                if (token === null) respond(message, 503, 'text/plain', '');
                else respond(message, 200, 'text/plain', token);
            } else if (path === `${prefix}event`) {
                respond(message, 204, 'text/plain', '');
                handlers.onEvent(uri.get_query());
            } else respond(message, 404, 'text/plain', '');
        });
        try {
            if (!server.listen_local(0, Soup.ServerListenOptions.IPV4_ONLY)) return null;
        } catch {
            return null;
        }
        const port = server.get_uris()[0]?.get_port() ?? -1;
        if (port <= 0) {
            server.disconnect();
            return null;
        }
        this.#server = server;
        return `http://127.0.0.1:${String(port)}${prefix}`;
    }

    stopServing(): void {
        this.#server?.disconnect();
        this.#server = null;
    }

    spawn(argv: string[], onExit: () => void): WebPlayerChild | null {
        try {
            GLib.mkdir_with_parents(this.profileDir, 0o700);
            const process = Gio.Subprocess.new(argv, Gio.SubprocessFlags.STDOUT_SILENCE | Gio.SubprocessFlags.STDERR_SILENCE);
            process.wait_async(null, () => {
                onExit();
            });
            return {
                terminate: () => {
                    process.send_signal(15);
                },
                kill: () => {
                    process.force_exit();
                },
            };
        } catch {
            return null;
        }
    }

    destroy(): void {
        this.stopServing();
    }
}
