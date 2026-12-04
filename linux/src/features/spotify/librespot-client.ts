import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import Soup from 'gi://Soup?version=3.0';
import {Timer} from '../../shared/timer.js';
import {
    AUTH_POLL_SECONDS,
    AUTH_TIMEOUT_MS,
    BIN_SUBDIR,
    BINARY_NAME,
    CONFIG_SUBDIR,
    DOWNLOAD_TIMEOUT_SECONDS,
    MPRIS_PATH,
    MPRIS_PLAYER,
    STATE_FILE,
    VERSION_FILE,
} from './librespot-client.const.js';
import type {LibrespotChild, LibrespotChildHandlers, LibrespotHost} from './librespot-client.types.js';
import {hasStoredCredentials} from './librespot.js';
import {MPRIS_NAME} from './librespot.const.js';

Gio._promisify(Gio.Subprocess.prototype, 'communicate_utf8_async', 'communicate_utf8_finish');
Gio._promisify(Gio.Subprocess.prototype, 'wait_check_async', 'wait_check_finish');
Gio._promisify(Gio.Subprocess.prototype, 'wait_async', 'wait_finish');
Gio._promisify(Gio.DataInputStream.prototype, 'read_line_async', 'read_line_finish');
Gio._promisify(Gio.InputStream.prototype, 'read_bytes_async', 'read_bytes_finish');
Gio._promisify(Gio.DBusConnection.prototype, 'call', 'call_finish');
Gio._promisify(Soup.Session.prototype, 'send_async', 'send_finish');

async function readLines(stream: Gio.InputStream, onLine: (line: string) => void, cancellable: Gio.Cancellable): Promise<void> {
    const data = new Gio.DataInputStream({base_stream: stream, close_base_stream: true});
    try {
        for (;;) {
            const [line] = await data.read_line_async(GLib.PRIORITY_DEFAULT, cancellable);
            if (line === null) return;
            onLine(new TextDecoder().decode(line));
        }
    } catch {
        return;
    }
}

function isExecutable(path: string): boolean {
    return GLib.file_test(path, GLib.FileTest.IS_EXECUTABLE) && !GLib.file_test(path, GLib.FileTest.IS_DIR);
}

export class LibrespotClient implements LibrespotHost {
    readonly configDir = GLib.build_filenamev([GLib.get_user_config_dir(), ...CONFIG_SUBDIR]);
    readonly #binDir = GLib.build_filenamev([GLib.get_user_data_dir(), ...BIN_SUBDIR]);
    readonly #session = new Soup.Session({timeout: DOWNLOAD_TIMEOUT_SECONDS, user_agent: 'frodo'});
    readonly #cancellable = new Gio.Cancellable();
    readonly #authTimer = new Timer();
    readonly #authPoll = new Timer();
    #auth: Gio.Subprocess | null = null;

    get #ownPath(): string {
        return GLib.build_filenamev([this.#binDir, BINARY_NAME]);
    }

    async machine(): Promise<string> {
        try {
            const process = Gio.Subprocess.new(['uname', '-m'], Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_SILENCE);
            const [stdout] = await process.communicate_utf8_async(null, this.#cancellable);
            return stdout.trim();
        } catch {
            return '';
        }
    }

    ownBinary(): boolean {
        return isExecutable(this.#ownPath);
    }

    binary(): string | null {
        if (this.ownBinary()) return this.#ownPath;
        return GLib.find_program_in_path(BINARY_NAME);
    }

    installedVersion(): string | null {
        try {
            const [ok, bytes] = GLib.file_get_contents(GLib.build_filenamev([this.#binDir, VERSION_FILE]));
            return ok ? new TextDecoder().decode(bytes).trim() || null : null;
        } catch {
            return null;
        }
    }

    hasCredentials(): boolean {
        try {
            const [ok, bytes] = GLib.file_get_contents(GLib.build_filenamev([this.configDir, STATE_FILE]));
            return ok && hasStoredCredentials(new TextDecoder().decode(bytes));
        } catch {
            return false;
        }
    }

    async download(url: string, onProgress: (fraction: number) => void): Promise<Uint8Array | null> {
        try {
            const message = Soup.Message.new('GET', url);
            const stream = await this.#session.send_async(message, GLib.PRIORITY_DEFAULT, this.#cancellable);
            if (message.get_status() !== Soup.Status.OK) return null;
            const total = message.get_response_headers().get_content_length();
            const chunks: Uint8Array[] = [];
            let read = 0;
            for (;;) {
                const bytes = await stream.read_bytes_async(64 * 1024, GLib.PRIORITY_DEFAULT, this.#cancellable);
                const chunk = bytes.toArray();
                if (chunk.length === 0) break;
                chunks.push(chunk);
                read += chunk.length;
                if (total > 0) onProgress(Math.min(1, read / total));
            }
            const all = new Uint8Array(read);
            let offset = 0;
            for (const chunk of chunks) {
                all.set(chunk, offset);
                offset += chunk.length;
            }
            return all;
        } catch {
            return null;
        }
    }

    sha256(bytes: Uint8Array): string {
        return GLib.compute_checksum_for_bytes(GLib.ChecksumType.SHA256, new GLib.Bytes(bytes)) ?? '';
    }

    async extract(bytes: Uint8Array, version: string): Promise<boolean> {
        let dir: string | null = null;
        try {
            dir = GLib.dir_make_tmp('frodo-go-librespot-XXXXXX');
            const archive = GLib.build_filenamev([dir, 'go-librespot.tar.gz']);
            GLib.file_set_contents(archive, bytes);
            const tar = Gio.Subprocess.new(['tar', '-xzf', archive, '-C', dir, BINARY_NAME], Gio.SubprocessFlags.STDERR_SILENCE);
            await tar.wait_check_async(this.#cancellable);
            const extracted = Gio.File.new_for_path(GLib.build_filenamev([dir, BINARY_NAME]));
            GLib.mkdir_with_parents(this.#binDir, 0o755);
            extracted.move(Gio.File.new_for_path(this.#ownPath), Gio.FileCopyFlags.OVERWRITE, null, null);
            GLib.chmod(this.#ownPath, 0o755);
            GLib.file_set_contents(GLib.build_filenamev([this.#binDir, VERSION_FILE]), `${version}\n`);
            return true;
        } catch {
            return false;
        } finally {
            if (dir !== null) this.#removeTree(Gio.File.new_for_path(dir));
        }
    }

    #removeTree(file: Gio.File): void {
        try {
            if (file.query_file_type(Gio.FileQueryInfoFlags.NOFOLLOW_SYMLINKS, null) === Gio.FileType.DIRECTORY) {
                const children = file.enumerate_children('standard::name', Gio.FileQueryInfoFlags.NOFOLLOW_SYMLINKS, null);
                for (let info = children.next_file(null); info !== null; info = children.next_file(null)) {
                    this.#removeTree(file.get_child(info.get_name()));
                }
                children.close(null);
            }
            file.delete(null);
        } catch {
            return;
        }
    }

    remove(): Promise<void> {
        this.#removeTree(Gio.File.new_for_path(this.#ownPath));
        this.#removeTree(Gio.File.new_for_path(GLib.build_filenamev([this.#binDir, VERSION_FILE])));
        this.#removeTree(Gio.File.new_for_path(this.configDir));
        return Promise.resolve();
    }

    async authenticate(argv: string[], onLine: (line: string) => void): Promise<boolean> {
        this.cancelAuthenticate();
        try {
            GLib.mkdir_with_parents(this.configDir, 0o700);
            const process = Gio.Subprocess.new(argv, Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_MERGE);
            this.#auth = process;
            this.#authTimer.once(AUTH_TIMEOUT_MS, () => {
                this.cancelAuthenticate();
            });
            this.#authPoll.every(AUTH_POLL_SECONDS, () => {
                if (!this.hasCredentials()) return;
                process.send_signal(15);
            });
            const stdout = process.get_stdout_pipe();
            if (stdout !== null) void readLines(stdout, onLine, this.#cancellable);
            await process.wait_async(this.#cancellable);
            return this.hasCredentials();
        } catch {
            return false;
        } finally {
            this.#authTimer.stop();
            this.#authPoll.stop();
            this.#auth = null;
        }
    }

    cancelAuthenticate(): void {
        this.#auth?.force_exit();
        this.#auth = null;
        this.#authTimer.stop();
        this.#authPoll.stop();
    }

    spawn(argv: string[], handlers: LibrespotChildHandlers): LibrespotChild | null {
        try {
            const process = Gio.Subprocess.new(argv, Gio.SubprocessFlags.STDOUT_SILENCE | Gio.SubprocessFlags.STDERR_PIPE);
            const stderr = process.get_stderr_pipe();
            if (stderr !== null) {
                void readLines(
                    stderr,
                    line => {
                        handlers.onStderr(line);
                    },
                    this.#cancellable,
                );
            }
            process.wait_async(null, () => {
                handlers.onExit();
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

    async isPlaying(): Promise<boolean> {
        try {
            const reply = await Gio.DBus.session.call(
                MPRIS_NAME,
                MPRIS_PATH,
                'org.freedesktop.DBus.Properties',
                'Get',
                new GLib.Variant('(ss)', [MPRIS_PLAYER, 'PlaybackStatus']),
                null,
                Gio.DBusCallFlags.NONE,
                2000,
                this.#cancellable,
            );
            return JSON.stringify(reply.recursiveUnpack()) === '["Playing"]';
        } catch {
            return false;
        }
    }

    openUri(uri: string): void {
        try {
            Gio.AppInfo.launch_default_for_uri(uri, null);
        } catch {
            return;
        }
    }

    destroy(): void {
        this.cancelAuthenticate();
        this.#authTimer.destroy();
        this.#authPoll.destroy();
        this.#cancellable.cancel();
        this.#session.abort();
    }
}
