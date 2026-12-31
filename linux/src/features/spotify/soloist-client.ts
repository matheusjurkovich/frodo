import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import Soup from 'gi://Soup?version=3.0';
import {
    API_KEY_FILE,
    BIN_SUBDIR,
    BINARY_NAME,
    DATA_SUBDIR,
    DOWNLOAD_TIMEOUT_SECONDS,
    USERS_DIR,
    VERSION_FILE,
    WS_ADDR_FILE,
    WS_PORT_FILE,
} from './soloist-client.const.js';
import type {SoloistChild, SoloistChildHandlers, SoloistHost, SoloistSocket} from './soloist-client.types.js';
import {hasSession} from './soloist.js';
import {readTextFile} from '../../shared/files.js';
import {logUnlessCancelled} from '../../shared/log.js';

Gio._promisify(Gio.Subprocess.prototype, 'communicate_utf8_async', 'communicate_utf8_finish');
Gio._promisify(Gio.Subprocess.prototype, 'wait_check_async', 'wait_check_finish');
Gio._promisify(Gio.DataInputStream.prototype, 'read_line_async', 'read_line_finish');
Gio._promisify(Gio.InputStream.prototype, 'read_bytes_async', 'read_bytes_finish');
Gio._promisify(Gio.File.prototype, 'replace_contents_bytes_async', 'replace_contents_finish');
Gio._promisify(Soup.Session.prototype, 'send_async', 'send_finish');
Gio._promisify(Soup.Session.prototype, 'websocket_connect_async', 'websocket_connect_finish');

async function readLines(stream: Gio.InputStream, onLine: (line: string) => void, cancellable: Gio.Cancellable): Promise<void> {
    const data = new Gio.DataInputStream({base_stream: stream, close_base_stream: true});
    try {
        for (;;) {
            const [line] = await data.read_line_async(GLib.PRIORITY_DEFAULT, cancellable);
            if (line === null) return;
            onLine(new TextDecoder().decode(line));
        }
    } catch (error) {
        logUnlessCancelled(error, cancellable);
    }
}

async function readText(path: string): Promise<string> {
    return (await readTextFile(path))?.trim() ?? '';
}

async function writeBytes(path: string, bytes: Uint8Array, cancellable: Gio.Cancellable | null): Promise<void> {
    const file = Gio.File.new_for_path(path);
    await file.replace_contents_bytes_async(new GLib.Bytes(bytes), null, false, Gio.FileCreateFlags.NONE, cancellable);
}

function isExecutable(path: string): boolean {
    return GLib.file_test(path, GLib.FileTest.IS_EXECUTABLE) && !GLib.file_test(path, GLib.FileTest.IS_DIR);
}

function removeTree(file: Gio.File): void {
    const type = file.query_file_type(Gio.FileQueryInfoFlags.NOFOLLOW_SYMLINKS, null);
    if (type === Gio.FileType.UNKNOWN) return;
    try {
        if (type === Gio.FileType.DIRECTORY) {
            const children = file.enumerate_children('standard::name', Gio.FileQueryInfoFlags.NOFOLLOW_SYMLINKS, null);
            for (let info = children.next_file(null); info !== null; info = children.next_file(null)) {
                removeTree(file.get_child(info.get_name()));
            }
            children.close(null);
        }
        file.delete(null);
    } catch (error) {
        logError(error);
    }
}

export class SoloistClient implements SoloistHost {
    readonly dataDir: string;
    readonly cacheDir = GLib.build_filenamev([GLib.get_user_cache_dir(), ...DATA_SUBDIR]);
    readonly #binDir: string;
    readonly #session = new Soup.Session({timeout: DOWNLOAD_TIMEOUT_SECONDS, user_agent: 'frodo'});
    readonly #cancellable = new Gio.Cancellable();
    #version: string | null = null;

    constructor(dataHome = GLib.get_user_data_dir()) {
        this.dataDir = GLib.build_filenamev([dataHome, ...DATA_SUBDIR]);
        this.#binDir = GLib.build_filenamev([dataHome, ...BIN_SUBDIR]);
        void this.#loadVersion();
    }

    async #loadVersion(): Promise<void> {
        const version = await readText(this.#versionPath);
        this.#version ??= version || null;
    }

    get #ownPath(): string {
        return GLib.build_filenamev([this.#binDir, BINARY_NAME]);
    }

    get #versionPath(): string {
        return GLib.build_filenamev([this.#binDir, VERSION_FILE]);
    }

    async machine(): Promise<string> {
        try {
            const process = Gio.Subprocess.new(['uname', '-m'], Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_SILENCE);
            const [stdout] = await process.communicate_utf8_async(null, this.#cancellable);
            return stdout.trim();
        } catch (error) {
            logUnlessCancelled(error, this.#cancellable);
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
        return this.ownBinary() ? this.#version : null;
    }

    hasApiKey(): boolean {
        return GLib.file_test(GLib.build_filenamev([this.dataDir, ...API_KEY_FILE]), GLib.FileTest.EXISTS);
    }

    hasSession(): boolean {
        const entries: string[] = [];
        try {
            const dir = Gio.File.new_for_path(GLib.build_filenamev([this.dataDir, ...USERS_DIR]));
            const children = dir.enumerate_children('standard::name', Gio.FileQueryInfoFlags.NOFOLLOW_SYMLINKS, null);
            for (let info = children.next_file(null); info !== null; info = children.next_file(null)) entries.push(info.get_name());
            children.close(null);
        } catch {
            return false;
        }
        return hasSession(entries);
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
        } catch (error) {
            logUnlessCancelled(error, this.#cancellable);
            return null;
        }
    }

    async install(bytes: Uint8Array): Promise<string | null> {
        let dir: string | null = null;
        try {
            dir = GLib.dir_make_tmp('frodo-soloist-XXXXXX');
            const archive = GLib.build_filenamev([dir, 'soloist.tar.gz']);
            await writeBytes(archive, bytes, this.#cancellable);
            const tar = Gio.Subprocess.new(['tar', '-xzf', archive, '-C', dir, BINARY_NAME], Gio.SubprocessFlags.STDERR_SILENCE);
            await tar.wait_check_async(this.#cancellable);
            const extracted = GLib.build_filenamev([dir, BINARY_NAME]);
            GLib.chmod(extracted, 0o755);
            const check = Gio.Subprocess.new([extracted, '--version'], Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_MERGE);
            const [stdout] = await check.communicate_utf8_async(null, this.#cancellable);
            const version = stdout.split('\n')[0]?.trim() ?? '';
            if (!check.get_successful() || version === '') return null;
            GLib.mkdir_with_parents(this.#binDir, 0o755);
            Gio.File.new_for_path(extracted).move(Gio.File.new_for_path(this.#ownPath), Gio.FileCopyFlags.OVERWRITE, null, null);
            this.#version = version;
            await writeBytes(this.#versionPath, new TextEncoder().encode(`${version}\n`), null);
            return version;
        } catch (error) {
            logUnlessCancelled(error, this.#cancellable);
            return null;
        } finally {
            if (dir !== null) removeTree(Gio.File.new_for_path(dir));
        }
    }

    async saveApiKey(argv: string[], key: string): Promise<boolean> {
        try {
            GLib.mkdir_with_parents(this.dataDir, 0o700);
            const process = Gio.Subprocess.new(
                argv,
                Gio.SubprocessFlags.STDIN_PIPE | Gio.SubprocessFlags.STDOUT_SILENCE | Gio.SubprocessFlags.STDERR_SILENCE,
            );
            await process.communicate_utf8_async(`${key}\n`, this.#cancellable);
            return process.get_successful() && this.hasApiKey();
        } catch (error) {
            logUnlessCancelled(error, this.#cancellable);
            return false;
        }
    }

    remove(): Promise<void> {
        removeTree(Gio.File.new_for_path(this.#ownPath));
        removeTree(Gio.File.new_for_path(this.#versionPath));
        removeTree(Gio.File.new_for_path(this.dataDir));
        removeTree(Gio.File.new_for_path(this.cacheDir));
        return Promise.resolve();
    }

    spawn(argv: string[], handlers: SoloistChildHandlers): SoloistChild | null {
        try {
            GLib.mkdir_with_parents(this.dataDir, 0o700);
            const process = Gio.Subprocess.new(argv, Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_MERGE);
            const stdout = process.get_stdout_pipe();
            if (stdout !== null)
                void readLines(
                    stdout,
                    line => {
                        handlers.onLine(line);
                    },
                    this.#cancellable,
                );
            process.wait_async(null, () => {
                handlers.onExit(process.get_if_exited() ? process.get_exit_status() : -1);
            });
            return {
                terminate: () => {
                    process.send_signal(15);
                },
                kill: () => {
                    process.force_exit();
                },
            };
        } catch (error) {
            logError(error);
            return null;
        }
    }

    async openSocket(onClose: () => void): Promise<SoloistSocket | null> {
        const port = await readText(GLib.build_filenamev([this.dataDir, WS_PORT_FILE]));
        const address = (await readText(GLib.build_filenamev([this.dataDir, WS_ADDR_FILE]))) || '127.0.0.1';
        if (!/^\d+$/.test(port)) return null;
        try {
            const message = Soup.Message.new('GET', `ws://${address}:${port}`);
            const connection = await this.#session.websocket_connect_async(message, null, null, GLib.PRIORITY_DEFAULT, this.#cancellable);
            connection.connect('closed', onClose);
            return {
                send: text => {
                    if (connection.get_state() !== Soup.WebsocketState.OPEN) return false;
                    connection.send_text(text);
                    return true;
                },
                close: () => {
                    if (connection.get_state() === Soup.WebsocketState.OPEN) connection.close(Soup.WebsocketCloseCode.NORMAL, null);
                },
            };
        } catch {
            return null;
        }
    }

    destroy(): void {
        this.#cancellable.cancel();
        this.#session.abort();
    }
}
