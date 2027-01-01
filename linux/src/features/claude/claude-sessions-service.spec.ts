import GLib from 'gi://GLib';

import {ClaudeSessions} from './claude-sessions-service.js';
import {parentPid} from './claude-sessions.js';
import type {DecidedRequest} from './claude-sessions.types.js';
import {Timer} from '../../shared/timer.js';
import {createSettings, settle, waitFor} from '../../../tests/fixtures.js';

function changed(sessions: ClaudeSessions): Promise<void> {
    return new Promise((resolve, reject) => {
        const timer = new Timer();
        const off = sessions.on('changed', () => {
            timer.stop();
            off();
            resolve();
        });
        timer.once(2000, () => {
            off();
            reject(new Error('sem changed em 2 s'));
        });
    });
}

const NO_CLAUDE_DIR = '/nonexistent/frodo-claude';

describe('ClaudeSessions', () => {
    const settings = createSettings();
    settings.claudeProfiles = [{id: 't', label: 'T', configDir: '/nonexistent/frodo-sessions'}];
    const self = Number(GLib.file_read_link('/proc/self'));
    const dead = Number(new TextDecoder().decode(GLib.file_get_contents('/proc/sys/kernel/pid_max')[1]).trim());
    let dirs: string[] = [];

    function tmp(): string {
        const dir = GLib.dir_make_tmp('frodo-sessions-XXXXXX');
        dirs.push(dir);
        return dir;
    }

    afterEach(() => {
        for (const dir of dirs) GLib.spawn_command_line_sync(`rm -rf ${GLib.shell_quote(dir)}`);
        dirs = [];
    });

    it('instalar o hook do Claude grava em settings.json e tira a falha na hora', async () => {
        const claudeDir = `${tmp()}/.claude`;
        GLib.mkdir_with_parents(claudeDir, 0o700);
        const sessions = new ClaudeSessions({settings, root: tmp(), claudeDir});
        await waitFor(sessions, () => sessions.hookMissing());
        const notified = changed(sessions);
        expect(await sessions.installAgentHooks('claude')).toBeTrue();
        await notified;
        expect(sessions.hookMissing()).toBeFalse();
        const [, bytes] = GLib.file_get_contents(`${claudeDir}/settings.json`);
        expect(new TextDecoder().decode(bytes)).toContain('claude-session.sh claude');
        sessions.destroy();
    });

    it('remover o hook limpa o settings.json, guarda cópia e volta a faltar', async () => {
        const claudeDir = `${tmp()}/.claude`;
        GLib.mkdir_with_parents(claudeDir, 0o700);
        GLib.file_set_contents(`${claudeDir}/settings.json`, '{"model":"opus"}');
        const sessions = new ClaudeSessions({settings, root: tmp(), claudeDir});
        await sessions.installAgentHooks('claude');
        expect(await sessions.agentHooksInstalled('claude')).toBeTrue();
        expect(await sessions.uninstallAgentHooks('claude')).toBeTrue();
        expect(await sessions.agentHooksInstalled('claude')).toBeFalse();
        expect(sessions.hookMissing()).toBeTrue();
        const read = (name: string): string => new TextDecoder().decode(GLib.file_get_contents(`${claudeDir}/${name}`)[1]);
        expect(JSON.parse(read('settings.json'))).toEqual({model: 'opus'});
        expect(read('settings.json.frodo.bak')).toContain('claude-session.sh claude');
        sessions.destroy();
    });

    it('hook do provedor mostrado: cada um olha o próprio arquivo e Todos aceita qualquer um ligado', async () => {
        const codexHome = tmp();
        const before = GLib.getenv('CODEX_HOME');
        GLib.setenv('CODEX_HOME', codexHome, true);
        const own = createSettings();
        own.claudeProfiles = settings.claudeProfiles;
        own.setProviderEnabled('gemini', false);
        const sessions = new ClaudeSessions({settings: own, root: tmp(), claudeDir: NO_CLAUDE_DIR});
        const ready = (): Promise<boolean[]> =>
            Promise.all([sessions.hookReady('claude'), sessions.hookReady('codex'), sessions.hookReady(null)]);
        expect(await ready()).toEqual([false, false, false]);
        await sessions.installAgentHooks('codex');
        expect(await ready()).toEqual([false, true, true]);
        own.setProviderEnabled('codex', false);
        expect(await sessions.hookReady(null)).toBeFalse();
        sessions.destroy();
        if (before === null) GLib.unsetenv('CODEX_HOME');
        else GLib.setenv('CODEX_HOME', before, true);
    });

    it('só diz que dá para abrir quando a sessão tem janela na cadeia de processos', async () => {
        const scope = globalThis as unknown as {global?: unknown};
        const dir = tmp();
        const write = (id: string, pid: number | null): void => {
            GLib.file_set_contents(
                `${dir}/sessions/${id}.json`,
                JSON.stringify({pid, event: {session_id: id, cwd: '/r/x', hook_event_name: 'Stop'}}),
            );
        };
        GLib.mkdir_with_parents(`${dir}/sessions`, 0o700);
        write('a', self);
        write('b', null);
        const windows = [{get_pid: () => self}];
        const activate = jasmine.createSpy('activate');
        scope.global = {display: {list_all_windows: () => windows}};
        const sessions = new ClaudeSessions({settings, root: dir, claudeDir: NO_CLAUDE_DIR, activate});
        await changed(sessions);
        expect(['a', 'b', 'sumiu'].map(id => sessions.canFocus(id))).toEqual([true, false, false]);
        expect(activate).not.toHaveBeenCalled();
        expect(sessions.focus('a')).toBeTrue();
        expect(activate).toHaveBeenCalledOnceWith(windows[0]);
        windows.length = 0;
        expect(sessions.canFocus('a')).toBeFalse();
        expect(sessions.focus('a')).toBeFalse();
        sessions.destroy();
        delete scope.global;
    });

    it('finds the window of a parent process without reading the disk on each check', async () => {
        const scope = globalThis as unknown as {global?: unknown};
        const dir = tmp();
        const parent = parentPid(new TextDecoder().decode(GLib.file_get_contents(`/proc/${self}/stat`)[1]));
        GLib.mkdir_with_parents(`${dir}/sessions`, 0o700);
        const write = (pid: number | null): void => {
            GLib.file_set_contents(
                `${dir}/sessions/a.json`,
                JSON.stringify({pid, event: {session_id: 'a', cwd: '/r/x', hook_event_name: 'Stop'}}),
            );
        };
        write(parent);
        const windows = [{get_pid: () => self}];
        scope.global = {display: {list_all_windows: () => windows}};
        const sessions = new ClaudeSessions({settings, root: dir, claudeDir: NO_CLAUDE_DIR});
        await changed(sessions);
        expect(sessions.canFocus('a')).toBeFalse();
        write(self);
        await waitFor(sessions, () => sessions.canFocus('a'));
        windows[0] = {get_pid: () => parent ?? 0};
        const read = spyOn(GLib, 'file_get_contents').and.throwError('synchronous read');
        expect(sessions.canFocus('a')).toBeTrue();
        expect(read).not.toHaveBeenCalled();
        sessions.destroy();
        delete scope.global;
    });

    it('hook ausente só conta com a pasta do Claude Code presente', async () => {
        const claudeDir = `${tmp()}/.claude`;
        const sessions = new ClaudeSessions({settings, root: tmp(), claudeDir});
        await settle(50);
        expect(sessions.hookMissing()).toBeFalse();
        sessions.destroy();
        GLib.mkdir_with_parents(claudeDir, 0o700);
        const present = new ClaudeSessions({settings, root: tmp(), claudeDir});
        await waitFor(present, () => present.hookMissing());
        expect(present.hookMissing()).toBeTrue();
        present.destroy();
    });

    it('hook ausente aparece quando a pasta do Claude Code surge depois', async () => {
        const claudeDir = `${tmp()}/.claude`;
        const sessions = new ClaudeSessions({settings, root: tmp(), claudeDir});
        await settle(50);
        expect(sessions.hookMissing()).toBeFalse();
        GLib.mkdir_with_parents(claudeDir, 0o700);
        const start = Date.now();
        spyOn(Date, 'now').and.callFake(() => start + 31_000);
        expect(sessions.hookMissing()).toBeFalse();
        await waitFor(sessions, () => sessions.hookMissing());
        expect(sessions.hookMissing()).toBeTrue();
        sessions.destroy();
    });

    it('hook já instalado deixa de contar como ausente assim que os perfis do Claude são descobertos', async () => {
        const claudeDir = tmp();
        GLib.file_set_contents(`${claudeDir}/settings.json`, '{"hooks":{"Stop":[{"hooks":[{"command":"claude-session.sh"}]}]}}');
        const fresh = createSettings();
        const sessions = new ClaudeSessions({settings: fresh, root: tmp(), claudeDir});
        await waitFor(sessions, () => sessions.hookMissing());
        fresh.claudeProfiles = [{id: 'c', label: 'C', configDir: claudeDir}];
        await settle(50);
        expect(sessions.hookMissing()).toBeFalse();
        sessions.destroy();
    });

    it('cria a pasta que não existe', () => {
        const dir = `${tmp()}/nova`;
        const sessions = new ClaudeSessions({settings, root: dir, claudeDir: NO_CLAUDE_DIR});
        for (const sub of ['sessions', 'pending', 'decisions']) expect(GLib.file_test(`${dir}/${sub}`, GLib.FileTest.IS_DIR)).toBeTrue();
        sessions.destroy();
    });

    it('lê a pasta, ignora lixo e descarta sessão morta', async () => {
        const dir = tmp();
        GLib.mkdir_with_parents(`${dir}/sessions`, 0o700);
        GLib.file_set_contents(
            `${dir}/sessions/a.json`,
            JSON.stringify({pid: self, event: {session_id: 'a', cwd: '/r/x', transcript_path: '/t', hook_event_name: 'Stop'}}),
        );
        GLib.file_set_contents(`${dir}/sessions/b.json`, '{');
        GLib.file_set_contents(
            `${dir}/sessions/c.json`,
            JSON.stringify({pid: dead, event: {session_id: 'c', cwd: '/r/y', transcript_path: '/t', hook_event_name: 'Stop'}}),
        );
        const sessions = new ClaudeSessions({settings, root: dir, claudeDir: NO_CLAUDE_DIR});
        await changed(sessions);
        expect(sessions.sessions.map(state => state.sessionId)).toEqual(['a']);
        expect(GLib.file_test(`${dir}/sessions/c.json`, GLib.FileTest.EXISTS)).toBeFalse();
        sessions.destroy();
    });

    it('segue arquivos novos e o fim da sessão', async () => {
        const dir = tmp();
        const sessions = new ClaudeSessions({settings, root: dir, claudeDir: NO_CLAUDE_DIR});
        await changed(sessions);
        const write = (name: string): void => {
            GLib.file_set_contents(
                `${dir}/sessions/d.json`,
                JSON.stringify({pid: self, event: {session_id: 'd', cwd: '/r/z', transcript_path: '/t', hook_event_name: name}}),
            );
        };
        write('UserPromptSubmit');
        await changed(sessions);
        expect(sessions.sessions[0]?.status).toBe('working');
        write('SessionEnd');
        await changed(sessions);
        expect(sessions.sessions).toEqual([]);
        sessions.destroy();
    });

    it('arma a varredura de pid morto também com sessão parada', async () => {
        const dir = tmp();
        GLib.mkdir_with_parents(`${dir}/sessions`, 0o700);
        GLib.file_set_contents(
            `${dir}/sessions/a.json`,
            JSON.stringify({pid: self, event: {session_id: 'a', cwd: '/r/x', transcript_path: '/t', hook_event_name: 'Stop'}}),
        );
        const every = spyOn(Timer.prototype, 'every');
        const sessions = new ClaudeSessions({settings, root: dir, claudeDir: NO_CLAUDE_DIR});
        await changed(sessions);
        expect(sessions.sessions[0]?.status).toBe('done');
        expect(every).toHaveBeenCalledTimes(1);
        sessions.destroy();
    });

    it('listener que falha uma vez não para as atualizações', async () => {
        const dir = tmp();
        const log = spyOn(globalThis, 'logError');
        const sessions = new ClaudeSessions({settings, root: dir, claudeDir: NO_CLAUDE_DIR});
        await changed(sessions);
        const first = changed(sessions);
        let failed = false;
        sessions.on('changed', () => {
            if (failed) return;
            failed = true;
            throw new Error('listener quebrado');
        });
        const write = (name: string): void => {
            GLib.file_set_contents(
                `${dir}/sessions/e.json`,
                JSON.stringify({pid: self, event: {session_id: 'e', cwd: '/r/e', transcript_path: '/t', hook_event_name: name}}),
            );
        };
        write('UserPromptSubmit');
        await first;
        write('SessionEnd');
        await changed(sessions);
        expect(sessions.sessions).toEqual([]);
        expect(log).toHaveBeenCalledTimes(1);
        sessions.destroy();
    });

    function pendingFile(dir: string, name: string, pid: number, since: number): void {
        GLib.mkdir_with_parents(`${dir}/pending`, 0o700);
        GLib.file_set_contents(`${dir}/pending/${name}.json`, JSON.stringify({pid, tool: 'Bash', since}));
    }

    it('lista pedido pendente com pid vivo e ignora pid morto', async () => {
        const dir = tmp();
        pendingFile(dir, 's.r1', self, 10);
        pendingFile(dir, 's.r2', dead, 20);
        const sessions = new ClaudeSessions({settings, root: dir, claudeDir: NO_CLAUDE_DIR});
        await changed(sessions);
        expect(sessions.pending.map(pending => pending.key)).toEqual(['s.r1']);
        sessions.destroy();
    });

    it('segue pedido novo e pedido apagado pelo hook', async () => {
        const dir = tmp();
        const sessions = new ClaudeSessions({settings, root: dir, claudeDir: NO_CLAUDE_DIR});
        await changed(sessions);
        pendingFile(dir, 's.r1', self, 10);
        await changed(sessions);
        expect(sessions.pending.map(pending => pending.key)).toEqual(['s.r1']);
        GLib.unlink(`${dir}/pending/s.r1.json`);
        await changed(sessions);
        expect(sessions.pending).toEqual([]);
        sessions.destroy();
    });

    it('pendingFor devolve o mais antigo da sessão', async () => {
        const dir = tmp();
        pendingFile(dir, 's.r1', self, 20);
        pendingFile(dir, 's.r2', self, 10);
        pendingFile(dir, 't.r3', self, 5);
        const sessions = new ClaudeSessions({settings, root: dir, claudeDir: NO_CLAUDE_DIR});
        await changed(sessions);
        expect(sessions.pendingFor('s')?.key).toBe('s.r2');
        expect(sessions.pendingFor('x')).toBeNull();
        sessions.destroy();
    });

    it('decide grava o arquivo de decisão e tira o pedido na hora', async () => {
        const dir = tmp();
        pendingFile(dir, 's.r1', self, 10);
        const sessions = new ClaudeSessions({settings, root: dir, claudeDir: NO_CLAUDE_DIR});
        await changed(sessions);
        const pending = sessions.pendingFor('s');
        if (!pending) throw new Error('sem pedido');
        const decided: DecidedRequest[] = [];
        sessions.on('decided', item => decided.push(item));
        expect(sessions.decide(pending, 'allow')).toBeTrue();
        expect(sessions.pending).toEqual([]);
        expect(decided.length).toBe(1);
        expect(decided[0]?.decision).toBe('allow');
        expect(decided[0]?.request.key).toBe('s.r1');
        expect(decided[0]?.session).toBeNull();
        const [, bytes] = GLib.file_get_contents(`${dir}/decisions/s.r1.json`);
        expect(JSON.parse(new TextDecoder().decode(bytes))).toEqual({behavior: 'allow'});
        sessions.destroy();
    });

    it('decide entrega a sessão do pedido quando ela existe', async () => {
        const dir = tmp();
        GLib.mkdir_with_parents(`${dir}/sessions`, 0o700);
        GLib.file_set_contents(
            `${dir}/sessions/s.json`,
            JSON.stringify({pid: self, event: {session_id: 's', cwd: '/r/x', transcript_path: '/t', hook_event_name: 'Stop'}}),
        );
        pendingFile(dir, 's.r1', self, 10);
        const sessions = new ClaudeSessions({settings, root: dir, claudeDir: NO_CLAUDE_DIR});
        await changed(sessions);
        if (sessions.sessions.length === 0 || sessions.pending.length === 0) await changed(sessions);
        const pending = sessions.pendingFor('s');
        const [state] = sessions.sessions;
        if (!pending || !state) throw new Error('sem pedido ou sessão');
        const decided: DecidedRequest[] = [];
        sessions.on('decided', item => decided.push(item));
        sessions.decide(pending, 'deny');
        expect(decided.length).toBe(1);
        expect(decided[0]?.session).toEqual(state);
        sessions.destroy();
    });

    it('decidir mostra a sessão trabalhando até o arquivo dela mudar', async () => {
        const dir = tmp();
        GLib.mkdir_with_parents(`${dir}/sessions`, 0o700);
        const write = (name: string): void => {
            GLib.file_set_contents(
                `${dir}/sessions/s.json`,
                JSON.stringify({
                    pid: self,
                    event: {session_id: 's', cwd: '/r/x', transcript_path: '/t', hook_event_name: name, tool_name: 'Bash'},
                }),
            );
        };
        write('PermissionRequest');
        pendingFile(dir, 's.r1', self, 10);
        const sessions = new ClaudeSessions({settings, root: dir, claudeDir: NO_CLAUDE_DIR});
        await waitFor(sessions, () => sessions.sessions.length === 1 && sessions.pending.length === 1);
        expect(sessions.sessions[0]?.status).toBe('waiting');
        const pending = sessions.pendingFor('s');
        if (!pending) throw new Error('sem pedido');
        const decided: DecidedRequest[] = [];
        sessions.on('decided', item => decided.push(item));
        sessions.decide(pending, 'allow');
        expect(sessions.sessions[0]?.status).toBe('working');
        expect(decided[0]?.session?.status).toBe('waiting');
        write('PermissionRequest');
        await waitFor(sessions, () => sessions.sessions[0]?.status === 'waiting');
        expect(sessions.sessions[0]?.status).toBe('waiting');
        sessions.destroy();
    });

    it('decide devolve false e não grava nada quando o hook já saiu', async () => {
        const dir = tmp();
        pendingFile(dir, 's.r1', self, 10);
        const sessions = new ClaudeSessions({settings, root: dir, claudeDir: NO_CLAUDE_DIR});
        await changed(sessions);
        const pending = sessions.pendingFor('s');
        if (!pending) throw new Error('sem pedido');
        const decided: DecidedRequest[] = [];
        sessions.on('decided', item => decided.push(item));
        expect(sessions.decide({...pending, pid: dead}, 'deny')).toBeFalse();
        expect(decided).toEqual([]);
        expect(GLib.file_test(`${dir}/decisions/s.r1.json`, GLib.FileTest.EXISTS)).toBeFalse();
        sessions.destroy();
    });

    it('marca a extensão viva com o pid do shell e desmarca ao destruir', () => {
        const dir = tmp();
        const sessions = new ClaudeSessions({settings, root: dir, claudeDir: NO_CLAUDE_DIR});
        const [, bytes] = GLib.file_get_contents(`${dir}/alive`);
        expect(new TextDecoder().decode(bytes).trim()).toBe(`${self} gnome-shell`);
        sessions.destroy();
        expect(GLib.file_test(`${dir}/alive`, GLib.FileTest.EXISTS)).toBeFalse();
    });

    it('sem permitir pela pílula, tira a marca de vivo para o hook não esperar a ilha', () => {
        const dir = tmp();
        const sessions = new ClaudeSessions({settings, root: dir, claudeDir: NO_CLAUDE_DIR});
        settings.pillDecisions = false;
        expect(GLib.file_test(`${dir}/alive`, GLib.FileTest.EXISTS)).toBeFalse();
        settings.pillDecisions = true;
        const [, bytes] = GLib.file_get_contents(`${dir}/alive`);
        expect(new TextDecoder().decode(bytes).trim()).toBe(`${self} gnome-shell`);
        sessions.destroy();
    });

    it('não marca a extensão viva quando nasce com o permitir pela pílula desligado', () => {
        const dir = tmp();
        settings.pillDecisions = false;
        const sessions = new ClaudeSessions({settings, root: dir, claudeDir: NO_CLAUDE_DIR});
        expect(GLib.file_test(`${dir}/alive`, GLib.FileTest.EXISTS)).toBeFalse();
        sessions.destroy();
        settings.pillDecisions = true;
    });

    it('unmarks the live extension without a synchronous read', () => {
        const dir = tmp();
        const sessions = new ClaudeSessions({settings, root: dir, claudeDir: NO_CLAUDE_DIR});
        const read = spyOn(GLib, 'file_get_contents').and.throwError('synchronous read');
        sessions.destroy();
        expect(read).not.toHaveBeenCalled();
        expect(GLib.file_test(`${dir}/alive`, GLib.FileTest.EXISTS)).toBeFalse();
    });

    it('não apaga a marca de outro shell ao destruir', () => {
        const dir = tmp();
        const sessions = new ClaudeSessions({settings, root: dir, claudeDir: NO_CLAUDE_DIR});
        GLib.file_set_contents(`${dir}/alive`, '1\n');
        sessions.destroy();
        expect(GLib.file_test(`${dir}/alive`, GLib.FileTest.EXISTS)).toBeTrue();
    });
});
