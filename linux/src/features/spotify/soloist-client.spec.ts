import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import Soup from 'gi://Soup?version=3.0';

import {SoloistClient} from './soloist-client.js';
import {removeDirs, tmpDir, waitUntil, writeFile} from '../../../tests/fixtures.js';

const VERSION = 'soloist 1.4.0 (2026-12-01)';

describe('SoloistClient', () => {
    const dirs: string[] = [];
    let data: string;
    let clients: SoloistClient[];

    function create(): SoloistClient {
        const client = new SoloistClient(data);
        clients.push(client);
        return client;
    }

    function writeBinary(): string {
        const path = `${data}/frodo/bin/soloist`;
        writeFile(path, '#!/bin/sh\n');
        GLib.chmod(path, 0o755);
        return path;
    }

    async function archive(): Promise<Uint8Array> {
        const dir = tmpDir(dirs);
        writeFile(`${dir}/soloist`, `#!/bin/sh\necho '${VERSION}'\n`);
        const tar = Gio.Subprocess.new(['tar', '-czf', `${dir}/a.tar.gz`, '-C', dir, 'soloist'], Gio.SubprocessFlags.NONE);
        await tar.wait_check_async(null);
        return GLib.file_get_contents(`${dir}/a.tar.gz`)[1];
    }

    beforeEach(() => {
        data = tmpDir(dirs);
        clients = [];
    });

    afterEach(() => {
        for (const client of clients) client.destroy();
        removeDirs(dirs);
    });

    it('informa a versão instalada sem leitura síncrona', async () => {
        writeBinary();
        writeFile(`${data}/frodo/bin/soloist.version`, `${VERSION}\n`);
        const reads = spyOn(GLib, 'file_get_contents').and.callThrough();
        const client = create();
        await waitUntil(() => client.installedVersion() !== null);
        expect(client.installedVersion()).toBe(VERSION);
        expect(reads).not.toHaveBeenCalled();
    });

    it('a versão some junto com o binário', async () => {
        const binary = writeBinary();
        writeFile(`${data}/frodo/bin/soloist.version`, `${VERSION}\n`);
        const client = create();
        await waitUntil(() => client.installedVersion() !== null);
        GLib.unlink(binary);
        expect(client.installedVersion()).toBeNull();
    });

    it('instala o pacote sem gravação síncrona e informa a versão nova', async () => {
        const bytes = await archive();
        const client = create();
        const writes = spyOn(GLib, 'file_set_contents').and.callThrough();
        expect(await client.install(bytes)).toBe(VERSION);
        expect(client.installedVersion()).toBe(VERSION);
        expect(client.binary()).toBe(`${data}/frodo/bin/soloist`);
        expect(writes).not.toHaveBeenCalled();
        const next = create();
        await waitUntil(() => next.installedVersion() !== null);
        expect(next.installedVersion()).toBe(VERSION);
    });

    it('pacote inválido não instala nada', async () => {
        const client = create();
        expect(await client.install(new Uint8Array([1, 2, 3]))).toBeNull();
        expect(client.ownBinary()).toBeFalse();
        expect(client.installedVersion()).toBeNull();
    });

    it('conecta na porta que o player publicou, sem leitura síncrona', async () => {
        const server = new Soup.Server();
        const received: string[] = [];
        const open: Soup.WebsocketConnection[] = [];
        server.add_websocket_handler('/', null, null, (_server, _message, _path, connection) => {
            open.push(connection);
            connection.connect('message', (_connection, _type, message) => {
                received.push(new TextDecoder().decode(message.toArray()));
            });
        });
        server.listen_local(0, Soup.ServerListenOptions.IPV4_ONLY);
        writeFile(`${data}/frodo/soloist/ws.port`, `${server.get_uris()[0]?.get_port() ?? 0}\n`);
        const reads = spyOn(GLib, 'file_get_contents').and.callThrough();
        const socket = await create().openSocket(() => undefined);
        expect(socket?.send('oi')).toBeTrue();
        await waitUntil(() => received.length > 0);
        expect(received).toEqual(['oi']);
        expect(reads).not.toHaveBeenCalled();
        socket?.close();
        server.disconnect();
    });

    it('sem porta publicada não conecta', async () => {
        expect(await create().openSocket(() => undefined)).toBeNull();
    });
});
