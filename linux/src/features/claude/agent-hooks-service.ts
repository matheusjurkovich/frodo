import GLib from 'gi://GLib';
import {hasFrodoHooks, withFrodoHooks, withoutFrodoHooks} from './agent-hooks.js';
import {HOOK_SCRIPT_NAME} from './agent-hooks.const.js';
import type {HookedAgent} from './agent-hooks.types.js';
import {Emitter} from '../../shared/emitter.js';
import {readTextFile} from '../../shared/files.js';
import type {Disposer} from '../../shared/disposables.types.js';
import type {FrodoSettings} from '../../settings/frodo-settings.js';
import {EXTENSION_UUID, RECHECK_SECONDS} from './agent-hooks-service.const.js';

function agentConfigPath(agent: HookedAgent, claudeDir: string): string {
    const home = GLib.get_home_dir();
    if (agent === 'claude') return GLib.build_filenamev([claudeDir, 'settings.json']);
    return agent === 'codex'
        ? GLib.build_filenamev([GLib.getenv('CODEX_HOME') ?? GLib.build_filenamev([home, '.codex']), 'hooks.json'])
        : GLib.build_filenamev([home, '.gemini', 'settings.json']);
}

export class AgentHooks extends Emitter<{changed: []}> {
    readonly #settings: FrodoSettings;
    readonly #claudeDir: string;
    readonly #disposeProfiles: Disposer;
    #claudeInstalled = false;
    #claudeDirExists = false;
    #checks = 0;
    #checkedAt = 0;
    #destroyed = false;

    constructor(settings: FrodoSettings, claudeDir = GLib.build_filenamev([GLib.get_home_dir(), '.claude'])) {
        super();
        this.#settings = settings;
        this.#claudeDir = claudeDir;
        this.#disposeProfiles = settings.onChanged('claude-profiles', () => {
            void this.#check();
        });
        void this.#check();
    }

    claudeInstalled(): boolean {
        if (!this.#claudeInstalled && Date.now() - this.#checkedAt >= RECHECK_SECONDS * 1000) void this.#check();
        return this.#claudeInstalled;
    }

    claudeDirExists(): boolean {
        return this.#claudeDirExists;
    }

    async installed(agent: HookedAgent): Promise<boolean> {
        return hasFrodoHooks(await readTextFile(agentConfigPath(agent, this.#claudeDir)));
    }

    async #rewrite(agent: HookedAgent, change: (text: string | null) => string | null): Promise<boolean> {
        const path = agentConfigPath(agent, this.#claudeDir);
        const before = await readTextFile(path);
        const after = change(before);
        if (after === null) return false;
        if (after === before) return true;
        try {
            GLib.mkdir_with_parents(GLib.path_get_dirname(path), 0o700);
            if (before !== null) GLib.file_set_contents(`${path}.frodo.bak`, before);
            GLib.file_set_contents(path, after);
            return true;
        } catch (error) {
            logError(error as object);
            return false;
        }
    }

    async install(agent: HookedAgent): Promise<boolean> {
        const script = GLib.build_filenamev([
            GLib.get_user_data_dir(),
            'gnome-shell',
            'extensions',
            EXTENSION_UUID,
            'hooks',
            HOOK_SCRIPT_NAME,
        ]);
        if (!(await this.#rewrite(agent, text => withFrodoHooks(text, agent, script)))) return false;
        if (agent === 'claude' && !this.#claudeInstalled && !this.#destroyed) {
            this.#claudeInstalled = true;
            this.emit('changed');
        }
        return true;
    }

    async uninstall(agent: HookedAgent): Promise<boolean> {
        if (!(await this.#rewrite(agent, withoutFrodoHooks))) return false;
        if (agent === 'claude' && !this.#destroyed) await this.#check();
        return true;
    }

    async #check(): Promise<void> {
        const check = ++this.#checks;
        this.#checkedAt = Date.now();
        const texts = await Promise.all(
            this.#settings.claudeProfiles.map(({configDir}) => readTextFile(GLib.build_filenamev([configDir, 'settings.json']))),
        );
        if (this.#destroyed || check !== this.#checks) return;
        const installed = texts.some(hasFrodoHooks);
        const dirExists = GLib.file_test(this.#claudeDir, GLib.FileTest.IS_DIR);
        if (installed === this.#claudeInstalled && dirExists === this.#claudeDirExists) return;
        this.#claudeInstalled = installed;
        this.#claudeDirExists = dirExists;
        this.emit('changed');
    }

    destroy(): void {
        this.#destroyed = true;
        this.#disposeProfiles();
        this.clearListeners();
    }
}
