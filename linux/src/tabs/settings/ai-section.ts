import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';
import type {HookedAgent} from '../../features/claude/agent-hooks.types.js';
import {defaultConfigDir} from '../../features/claude/claude-client.js';
import {isActiveProfile} from '../../features/claude/claude-profiles.js';
import {profileFor} from '../../features/claude/claude-profiles-service.js';
import {expandHome} from '../../settings/claude-profile.js';
import type {ClaudeProfile} from '../../settings/claude-profile.types.js';
import type {AiProvider} from '../../settings/schema-values.js';
import {GEMINI_DAILY_LIMITS} from '../../settings/schema-values.const.js';
import {Disposables} from '../../shared/disposables.js';
import {formatNumber} from '../../shared/format.js';
import {chip, iconButton, setButtonText, textButton} from '../../shared/ui/buttons.js';
import {frodoIcon} from '../../shared/ui/icons.js';
import {column, dimLabel, label, row, wrappedLabel} from '../../shared/ui/layout.js';
import {providerTile} from '../../shared/ui/provider-tile.js';
import {keepFocus} from './keep-focus.js';
import {Bindings, fieldError, group, line, named} from './settings-rows.js';
import type {SettingsSection} from './settings-rows.types.js';
import {POLL_MINUTES, HOOK_PATHS} from './ai-section.const.js';
import {folderProblem, hookText, renamedProfiles} from './ai-section-rules.js';
import type {AiSectionDependencies} from './ai-section.types.js';

function homePath(path: string): string {
    const home = GLib.get_home_dir();
    return path.startsWith(`${home}/`) ? `~${path.slice(home.length)}` : path;
}

export class AiSection implements SettingsSection {
    readonly actor = column('frodo-settings-section');
    readonly #deps: AiSectionDependencies;
    readonly #disposables = new Disposables();
    readonly #bindings: Bindings;
    readonly #profiles = column('frodo-settings-profiles');
    readonly #rows = new Map<string, {readonly remove: St.Button; readonly rename: (label: string) => void}>();
    readonly #newProfile = named(
        new St.Entry({style_class: 'frodo-entry frodo-mono', hint_text: '~/.claude-trabalho', can_focus: true, x_expand: true}),
        'Pasta de outro perfil',
    );
    readonly #folderError = fieldError(this.#newProfile);
    readonly #cancellable = new Gio.Cancellable();

    constructor(deps: AiSectionDependencies) {
        this.#deps = deps;
        this.#bindings = new Bindings(this.#disposables, deps.settings);
        this.#typing(this.#newProfile);
        this.actor.add_child(this.#usage());
        this.actor.add_child(this.#notices());
        this.actor.add_child(
            group('Permissões', [
                this.#bindings.toggleLine(
                    'Permitir e negar pela pílula',
                    'Desligado, o pedido de permissão da IA fica só no terminal e não prende a pílula',
                    'pillDecisions',
                ),
            ]),
        );
        this.actor.add_child(this.#claude());
        this.actor.add_child(this.#codex());
        this.actor.add_child(this.#gemini());
        this.#disposables.add(
            deps.settings.onChanged('claude-profiles', () => {
                this.#renderProfiles();
            }),
        );
        this.#renderProfiles();
    }

    #typing(entry: St.Entry, onEscape?: () => boolean): void {
        entry.clutter_text.connect('key-focus-in', () => {
            this.#deps.grabKeyboard(entry.clutter_text, onEscape);
        });
    }

    #usage(): St.BoxLayout {
        const bindings = this.#bindings;
        return group('Uso', [
            bindings.stepperLine('Atualizar uso a cada', POLL_MINUTES, 'min', 'claudePollMinutes'),
            bindings.toggleLine('Mostrar uso restante em vez do usado', null, 'claudeShowRemaining'),
        ]);
    }

    #notices(): St.BoxLayout {
        const bindings = this.#bindings;
        return group('Avisos', [
            bindings.toggleLine('Avisar quando terminar', 'Notificação quando Claude, Codex ou Gemini termina a resposta', 'notifyDone'),
            bindings.toggleLine('Avisar cota alta', 'E quando a cota renova', 'notifyQuota'),
        ]);
    }

    #follow(provider: AiProvider, title: string, subtitle: string): St.BoxLayout {
        const settings = this.#deps.settings;
        const item = line(
            label(title, 'frodo-settings-text frodo-settings-line-strong'),
            subtitle,
            this.#bindings.switch(
                title,
                () => settings.providerEnabled(provider),
                checked => {
                    settings.setProviderEnabled(provider, checked);
                },
                ['disabled-ai'],
            ),
        );
        item.insert_child_at_index(providerTile(provider, 32), 0);
        return item;
    }

    #claude(): St.BoxLayout {
        const add = (): void => {
            this.#addProfile();
        };
        this.#newProfile.clutter_text.connect('activate', add);
        const adder = row('frodo-settings-row');
        adder.add_child(this.#newProfile);
        adder.add_child(textButton('Adicionar perfil', add, 'control', frodoIcon('plus')));
        const profiles = column('frodo-settings-line frodo-settings-stack');
        profiles.add_child(label('Perfis', 'frodo-settings-text'));
        profiles.add_child(this.#profiles);
        profiles.add_child(adder);
        profiles.add_child(this.#folderError.actor);
        return group('Claude Code', [
            this.#follow('claude', 'Acompanhar o Claude Code', 'Cotas pela conta, sessões pelo hook em ~/.claude/settings.json'),
            this.#hookLine('claude', 'Sessões e permissões', 'Mostra o status e deixa aprovar ou negar pedidos pela ilha'),
            profiles,
        ]);
    }

    #codex(): St.BoxLayout {
        return group('Codex', [
            this.#follow('codex', 'Acompanhar o Codex', 'Cotas e consumo lidos de ~/.codex/sessions'),
            this.#hookLine('codex', 'Sessões e permissões', 'Mostra o status e deixa aprovar ou negar pedidos pela ilha'),
        ]);
    }

    #gemini(): St.BoxLayout {
        const limits = GEMINI_DAILY_LIMITS.map(limit => ({id: limit, label: formatNumber(limit)}));
        return group('Gemini CLI', [
            this.#follow('gemini', 'Acompanhar o Gemini CLI', 'Tokens e sessões lidos de ~/.gemini/tmp'),
            line(
                'Limite diário de pedidos',
                'O Gemini CLI não informa a cota; a ilha conta os pedidos do dia. 1.000 no login com Google, 1.500 no Code Assist Standard, 2.000 no Enterprise.',
                this.#bindings.numbers(limits, 'geminiDailyLimit').actor,
            ),
            this.#hookLine(
                'gemini',
                'Status das sessões',
                'O Gemini CLI não deixa responder pedidos por hook: a ilha avisa e abre o terminal',
            ),
        ]);
    }

    #hookLine(agent: HookedAgent, title: string, subtitle: string): St.BoxLayout {
        const status = wrappedLabel('', 'frodo-settings-subtitle');
        status.visible = false;
        const show = (text: string, tone: 'ok' | 'danger'): void => {
            status.text = text;
            status.style_class = `frodo-settings-subtitle frodo-status-${tone}`;
            status.visible = true;
        };
        let installed = false;
        const button = textButton('Instalar hook', () => {
            const {sessions} = this.#deps;
            const installing = !installed;
            void (installing ? sessions.installAgentHooks(agent) : sessions.uninstallAgentHooks(agent)).then(ok => {
                if (this.#cancellable.is_cancelled()) return;
                if (ok) void refresh(installing);
                else show(`Não deu para alterar ${HOOK_PATHS[agent]}. Confira se o arquivo é JSON válido.`, 'danger');
            });
        });
        const refresh = async (justInstalled = false): Promise<void> => {
            installed = await this.#deps.sessions.agentHooksInstalled(agent);
            if (this.#cancellable.is_cancelled()) return;
            setButtonText(button, installed ? 'Remover hook' : 'Instalar hook');
            if (installed) show(hookText(agent, justInstalled), 'ok');
            else status.visible = false;
        };
        void refresh();
        const text = column('frodo-settings-line-text');
        text.add_child(wrappedLabel(subtitle, 'frodo-settings-subtitle'));
        text.add_child(status);
        return line(title, text, button);
    }

    #renderProfiles(): void {
        const profiles = this.#deps.settings.claudeProfiles;
        if (profiles.length > 0 && profiles.length === this.#rows.size && profiles.every(({id}) => this.#rows.has(id))) {
            for (const {id, label: text} of profiles) this.#rows.get(id)?.rename(text);
            return;
        }
        keepFocus(
            () => [[...this.#rows.values()].map(({remove}) => remove), [this.#newProfile]],
            () => {
                this.#rows.clear();
                this.#profiles.destroy_all_children();
                const defaultDir = defaultConfigDir();
                for (const profile of profiles) this.#profiles.add_child(this.#profileRow(profile, isActiveProfile(profile, defaultDir)));
                if (profiles.length === 0) this.#profiles.add_child(dimLabel('Abra a aba IA uma vez para detectar os perfis'));
            },
        );
    }

    #profileRow(profile: ClaudeProfile, active: boolean): St.BoxLayout {
        const settings = this.#deps.settings;
        const name = named(
            new St.Entry({style_class: 'frodo-entry', hint_text: 'Nome do perfil', can_focus: true, x_expand: true}),
            'Nome do perfil',
        );
        this.#typing(name, () => {
            restore();
            return false;
        });
        const remove = iconButton(
            frodoIcon('close'),
            '',
            () => {
                settings.claudeProfiles = settings.claudeProfiles.filter(other => other.id !== profile.id);
            },
            'ghost',
            32,
        );
        const rename = (text: string): void => {
            if (name.text !== text) name.text = text;
            remove.accessible_name = `Remover perfil ${text}`;
        };
        rename(profile.label);
        this.#rows.set(profile.id, {remove, rename});
        const restore = (): void => {
            rename(settings.claudeProfiles.find(({id}) => id === profile.id)?.label ?? profile.label);
        };
        const save = (): void => {
            if (this.#cancellable.is_cancelled()) return;
            const profiles = settings.claudeProfiles;
            const renamed = renamedProfiles(profiles, profile.id, name.text);
            if (renamed) settings.claudeProfiles = renamed;
            else restore();
        };
        name.clutter_text.connect('activate', save);
        name.clutter_text.connect('key-focus-out', save);
        const text = column('frodo-settings-profile');
        text.x_expand = true;
        text.add_child(name);
        text.add_child(label(homePath(profile.configDir), 'frodo-integration-subtitle frodo-mono'));
        const item = row('frodo-settings-profile-row');
        item.add_child(text);
        if (active) item.add_child(chip('ativo', 'accent'));
        item.add_child(remove);
        return item;
    }

    #addProfile(): void {
        const settings = this.#deps.settings;
        const path = expandHome(this.#newProfile.text, GLib.get_home_dir());
        const profiles = settings.claudeProfiles;
        const problem = folderProblem(path, GLib.file_test(path, GLib.FileTest.IS_DIR), profiles);
        if (problem !== null) {
            this.#folderError.show(problem);
            return;
        }
        this.#newProfile.text = '';
        settings.claudeProfiles = [...profiles, profileFor(path)];
    }

    destroy(): void {
        this.#cancellable.cancel();
        this.#disposables.dispose();
        this.actor.destroy();
    }
}
