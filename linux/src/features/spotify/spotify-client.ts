import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import Soup from 'gi://Soup?version=3.0';
import {API_PORT} from './librespot.const.js';
import {HTTP_TIMEOUT_SECONDS} from './spotify-client.const.js';
import type {HttpMethod, SpotifyBackend, SpotifyHttpResponse} from './spotify-client.types.js';

Gio._promisify(Soup.Session.prototype, 'send_and_read_async');

export class SpotifyClient implements SpotifyBackend {
    readonly #session = new Soup.Session({timeout: HTTP_TIMEOUT_SECONDS, user_agent: 'frodo'});
    readonly #cancellable = new Gio.Cancellable();

    async request(method: HttpMethod, path: string, body?: string): Promise<SpotifyHttpResponse> {
        try {
            const message = Soup.Message.new(method, `http://127.0.0.1:${String(API_PORT)}${path}`);
            if (body !== undefined) message.set_request_body_from_bytes('application/json', new GLib.Bytes(new TextEncoder().encode(body)));
            else if (method === 'POST') message.get_request_headers().append('Content-Length', '0');
            const bytes = await this.#session.send_and_read_async(message, GLib.PRIORITY_DEFAULT, this.#cancellable);
            return {status: message.get_status(), body: new TextDecoder().decode(bytes.toArray())};
        } catch {
            return {status: 0, body: ''};
        }
    }

    destroy(): void {
        this.#cancellable.cancel();
        this.#session.abort();
    }
}
