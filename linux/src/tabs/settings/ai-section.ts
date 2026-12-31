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
import {Bindings, fieldError, group, line, named, numberOptions} from './settings-rows.js';
import type {SettingsSection} from './settings-rows.types.js';
import {POLL_MINUTES, HOOK_AGENT_NAMES, HOOK_PATHS} from './ai-section.const.js';
import {folderProblem, geminiLimitHint, hookText, renamedProfiles} from './ai-section-rules.js';
import type {AiSectionDependencies} from './ai-section.types.js';
import {t} from '../../shared/i18n/i18n.js';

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
        new St.Entry({
            style_class: 'frodo-entry frodo-mono',
            hint_text: t.settings.ai.otherProfileExample,
            can_focus: true,
            x_expand: true,
        }),
        t.settings.ai.otherProfileFolder,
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
            group(t.settings.ai.permissions, [
                this.#bindings.toggleLine(t.settings.ai.decideOnPill, t.settings.ai.decideOnPillHint, 'pillDecisions'),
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
        return group(t.settings.ai.usage, [
            bindings.stepperLine(t.settings.ai.pollEvery, POLL_MINUTES, t.format.minutes, 'claudePollMinutes'),
            bindings.toggleLine(t.settings.ai.showRemaining, null, 'claudeShowRemaining'),
        ]);
    }

    #notices(): St.BoxLayout {
        const bindings = this.#bindings;
        return group(t.settings.ai.notices, [
            bindings.toggleLine(t.settings.ai.notifyDone, t.settings.ai.notifyDoneHint, 'notifyDone'),
            bindings.toggleLine(t.settings.ai.notifyQuota, t.settings.ai.notifyQuotaHint, 'notifyQuota'),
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
        adder.add_child(textButton(t.settings.ai.addProfile, add, 'control', frodoIcon('plus')));
        const profiles = column('frodo-settings-line frodo-settings-stack');
        profiles.add_child(label(t.settings.ai.profiles, 'frodo-settings-text'));
        profiles.add_child(this.#profiles);
        profiles.add_child(adder);
        profiles.add_child(this.#folderError.actor);
        return group('Claude Code', [
            this.#follow('claude', t.settings.ai.follow(HOOK_AGENT_NAMES.claude), t.settings.ai.claudeSource),
            this.#hookLine('claude', t.settings.ai.sessionsAndPermissions, t.settings.ai.sessionsAndPermissionsHint),
            profiles,
        ]);
    }

    #codex(): St.BoxLayout {
        return group('Codex', [
            this.#follow('codex', t.settings.ai.follow(HOOK_AGENT_NAMES.codex), t.settings.ai.codexSource),
            this.#hookLine('codex', t.settings.ai.sessionsAndPermissions, t.settings.ai.sessionsAndPermissionsHint),
        ]);
    }

    #gemini(): St.BoxLayout {
        const limits = numberOptions(GEMINI_DAILY_LIMITS, formatNumber);
        return group('Gemini CLI', [
            this.#follow('gemini', t.settings.ai.follow(HOOK_AGENT_NAMES.gemini), t.settings.ai.geminiSource),
            line(t.settings.ai.dailyLimit, geminiLimitHint(), this.#bindings.numbers(limits, 'geminiDailyLimit').actor),
            this.#hookLine('gemini', t.settings.ai.sessionStatus, t.settings.ai.sessionStatusHint),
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
        const button = textButton(t.common.installHook, () => {
            const {sessions} = this.#deps;
            const installing = !installed;
            void (installing ? sessions.installAgentHooks(agent) : sessions.uninstallAgentHooks(agent)).then(ok => {
                if (this.#cancellable.is_cancelled()) return;
                if (ok) void refresh(installing);
                else show(t.settings.ai.hookFailed(HOOK_PATHS[agent]), 'danger');
            });
        });
        const refresh = async (justInstalled = false): Promise<void> => {
            installed = await this.#deps.sessions.agentHooksInstalled(agent);
            if (this.#cancellable.is_cancelled()) return;
            setButtonText(button, installed ? t.settings.ai.removeHook : t.common.installHook);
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
                if (profiles.length === 0) this.#profiles.add_child(dimLabel(t.settings.ai.noProfiles));
            },
        );
    }

    #profileRow(profile: ClaudeProfile, active: boolean): St.BoxLayout {
        const settings = this.#deps.settings;
        const name = named(
            new St.Entry({style_class: 'frodo-entry', hint_text: t.settings.ai.profileName, can_focus: true, x_expand: true}),
            t.settings.ai.profileName,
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
            remove.accessible_name = t.settings.ai.removeProfile(text);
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
        if (active) item.add_child(chip(t.ai.active, 'accent'));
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
