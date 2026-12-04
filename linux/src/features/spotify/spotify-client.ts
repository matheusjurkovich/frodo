import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import Secret from 'gi://Secret';
import Shell from 'gi://Shell';
import Soup from 'gi://Soup?version=3.0';
import {settle} from '../../shared/settle.js';
import {CALLBACK_PATH, CALLBACK_PORT} from './spotify-auth.const.js';
import {
    CALLBACK_PAGE,
    HTTP_TIMEOUT_SECONDS,
    SECRET_ATTRIBUTES,
    SECRET_LABEL,
    SECRET_SCHEMA_NAME,
    SPOTIFY_DESKTOP_IDS,
} from './spotify-client.const.js';
import type {HttpMethod, SpotifyBackend, SpotifyHttpResponse} from './spotify-client.types.js';

Gio._promisify(Soup.Session.prototype, 'send_and_read_async');

export class SpotifyClient implements SpotifyBackend {
    readonly #session = new Soup.Session({timeout: HTTP_TIMEOUT_SECONDS, user_agent: 'frodo'});
    readonly #cancellable = new Gio.Cancellable();
    readonly #schema = Secret.Schema.new(SECRET_SCHEMA_NAME, Secret.SchemaFlags.NONE, {kind: Secret.SchemaAttributeType.STRING});
    #server: Soup.Server | null = null;

    async #send(message: Soup.Message): Promise<SpotifyHttpResponse> {
        try {
            const bytes = await this.#session.send_and_read_async(message, GLib.PRIORITY_DEFAULT, this.#cancellable);
            return {
                status: message.get_status(),
                body: new TextDecoder().decode(bytes.toArray()),
                retryAfter: message.get_response_headers().get_one('Retry-After'),
            };
        } catch {
            return {status: 0, body: '', retryAfter: null};
        }
    }

    request(method: HttpMethod, url: string, token: string, body: string | null): Promise<SpotifyHttpResponse> {
        const message = Soup.Message.new(method, url);
        message.get_request_headers().append('Authorization', `Bearer ${token}`);
        message.get_request_headers().append('Accept', 'application/json');
        if (body !== null) message.set_request_body_from_bytes('application/json', new GLib.Bytes(new TextEncoder().encode(body)));
        else if (method !== 'GET') message.get_request_headers().append('Content-Length', '0');
        return this.#send(message);
    }

    postForm(url: string, body: string): Promise<SpotifyHttpResponse> {
        const message = Soup.Message.new('POST', url);
        message.set_request_body_from_bytes('application/x-www-form-urlencoded', new GLib.Bytes(new TextEncoder().encode(body)));
        return this.#send(message);
    }

    lookupRefresh(): Promise<string | null> {
        return settle(callback => {
            Secret.password_lookup(this.#schema, SECRET_ATTRIBUTES, this.#cancellable, callback);
        }, Secret.password_lookup_finish).catch(() => null);
    }

    async storeRefresh(token: string): Promise<void> {
        await settle(callback => {
            Secret.password_store(
                this.#schema,
                SECRET_ATTRIBUTES,
                Secret.COLLECTION_DEFAULT,
                SECRET_LABEL,
                token,
                this.#cancellable,
                callback,
            );
        }, Secret.password_store_finish);
    }

    async clearRefresh(): Promise<void> {
        await settle(callback => {
            Secret.password_clear(this.#schema, SECRET_ATTRIBUTES, this.#cancellable, callback);
        }, Secret.password_clear_finish).catch(() => false);
    }

    randomBytes(length: number): Uint8Array {
        const stream = Gio.File.new_for_path('/dev/urandom').read(null);
        try {
            return stream.read_bytes(length, null).toArray();
        } finally {
            stream.close(null);
        }
    }

    sha256Hex(value: string): string {
        return GLib.compute_checksum_for_string(GLib.ChecksumType.SHA256, value, -1) ?? '';
    }

    listen(onQuery: (query: string | null) => void): boolean {
        this.stopListening();
        const server = new Soup.Server({});
        server.add_handler(CALLBACK_PATH, (_server, message) => {
            message.set_status(200, null);
            message.set_response('text/html; charset=utf-8', Soup.MemoryUse.COPY, CALLBACK_PAGE);
            onQuery(message.get_uri().get_query());
        });
        try {
            if (!server.listen_local(CALLBACK_PORT, Soup.ServerListenOptions.IPV4_ONLY)) return false;
        } catch {
            return false;
        }
        this.#server = server;
        return true;
    }

    stopListening(): void {
        this.#server?.disconnect();
        this.#server = null;
    }

    openUri(uri: string): void {
        try {
            Gio.AppInfo.launch_default_for_uri(uri, null);
        } catch {
            return;
        }
    }

    destroy(): void {
        this.stopListening();
        this.#cancellable.cancel();
        this.#session.abort();
    }
}

function activate(app: Shell.App | null): boolean {
    if (app === null) return false;
    app.activate();
    return true;
}

export function launchSpotifyApp(): boolean {
    for (const id of SPOTIFY_DESKTOP_IDS) {
        if (activate(Shell.AppSystem.get_default().lookup_app(id))) return true;
    }
    return false;
}

export function localDeviceNames(): string[] {
    return [GLib.get_host_name()];
}
