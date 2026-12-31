import Clutter from 'gi://Clutter';
import St from 'gi://St';
import {initials, isRepoName} from '../../features/github/github.js';
import {Disposables} from '../../shared/disposables.js';
import {iconButton, textButton} from '../../shared/ui/buttons.js';
import {frodoIcon} from '../../shared/ui/icons.js';
import {column, label, row, wrappedLabel} from '../../shared/ui/layout.js';
import {confirmRow} from './confirm-row.js';
import {keepFocus} from './keep-focus.js';
import {ACCOUNT_TONE} from './github-section.const.js';
import type {GitHubSectionDependencies} from './github-section.types.js';
import {Bindings, fieldError, group, itemWrap, line, named, numberOptions, options} from './settings-rows.js';
import type {SettingsSection} from './settings-rows.types.js';
import {t} from '../../shared/i18n/i18n.js';
import type {GitHubStatus} from '../../features/github/github-service.types.js';
import type {GitHubAuthMode} from '../../settings/schema-values.types.js';
import {GITHUB_ALERT_KINDS, GITHUB_AUTH_MODES, GITHUB_POLL_MINUTES, GITHUB_SCOPES} from '../../settings/schema-values.const.js';

function accountText(status: GitHubStatus, auth: GitHubAuthMode): string {
    switch (status) {
        case 'signed-out':
            return t.settings.github.signedOut[auth];
        case 'disabled':
            return t.settings.github.notConnected;
        case 'loading':
            return t.settings.github.connecting;
        case 'bad-token':
            return t.settings.github.badToken;
        case 'no-repos':
        case 'ok':
        case 'offline':
        case 'error':
            return t.settings.github.connected;
    }
}

export class GitHubSection implements SettingsSection {
    readonly actor = column('frodo-settings-section');
    readonly #deps: GitHubSectionDependencies;
    readonly #disposables = new Disposables();
    readonly #avatar = label('', 'frodo-github-avatar');
    readonly #account = label('', 'frodo-settings-text frodo-settings-line-strong');
    readonly #accountSub = wrappedLabel('', 'frodo-settings-subtitle');
    readonly #connect: St.Button;
    readonly #disconnect: St.Button;
    readonly #disconnectQuestion = wrappedLabel('', 'frodo-perf-confirm-text');
    readonly #disconnectAsk: St.BoxLayout;
    readonly #repoBox = column('frodo-github-repo-box');
    readonly #authHint = wrappedLabel('', 'frodo-settings-subtitle');
    readonly #tokenBox = column('frodo-github-repo-box');
    readonly #token = named(
        new St.PasswordEntry({style_class: 'frodo-entry', hint_text: 'github_pat_…', can_focus: true, x_expand: true}),
        t.settings.github.tokenName,
    );
    readonly #scopeHint = wrappedLabel('', 'frodo-settings-subtitle');
    readonly #chips = itemWrap('frodo-github-repo-chips');
    readonly #repoEntry = named(
        new St.Entry({style_class: 'frodo-entry', hint_text: t.settings.github.repoPlaceholder, can_focus: true, x_expand: true}),
        t.settings.github.repoName,
    );
    #removes: St.Button[] = [];

    constructor(deps: GitHubSectionDependencies) {
        this.#deps = deps;
        const {settings, github} = deps;
        const bindings = new Bindings(this.#disposables, settings);
        for (const entry of [this.#token, this.#repoEntry])
            entry.clutter_text.connect('key-focus-in', () => {
                deps.grabKeyboard(entry.clutter_text);
            });

        this.#connect = textButton(t.settings.connect, () => {
            if (settings.githubEnabled) void github.refresh();
            else github.connect();
        });
        this.#disconnect = textButton(t.settings.disconnect, () => {
            this.#disconnectAsk.visible = !this.#disconnectAsk.visible;
        });
        this.#disconnectAsk = confirmRow(this.#disconnectQuestion, t.settings.disconnect, () => {
            void github.disconnect();
        });
        const accountLine = line(this.#account, this.#accountSub, this.#connect, this.#disconnect);
        this.#avatar.y_align = Clutter.ActorAlign.CENTER;
        accountLine.insert_child_at_index(this.#avatar, 0);

        const tokenError = fieldError(this.#token);
        const saveToken = (): void => {
            const token = this.#token.text.trim();
            if (token === '') return;
            github.saveToken(token).then(
                () => {
                    this.#token.text = '';
                },
                () => {
                    tokenError.show(t.settings.github.keyringFailed);
                },
            );
        };
        this.#token.clutter_text.connect('activate', saveToken);
        const tokenRow = row('frodo-github-token');
        tokenRow.add_child(this.#token);
        tokenRow.add_child(textButton(t.settings.github.saveToKeyring, saveToken, 'primary'));
        this.#tokenBox.add_child(tokenRow);
        this.#tokenBox.add_child(tokenError.actor);

        this.actor.add_child(
            group(t.settings.account, [
                accountLine,
                this.#disconnectAsk,
                line(
                    t.settings.github.howItConnects,
                    this.#authHint,
                    bindings.choice(options(GITHUB_AUTH_MODES, t.settings.github.authModes), 'githubAuth'),
                ),
                this.#tokenBox,
            ]),
        );

        const repoError = fieldError(this.#repoEntry);
        const addRepo = (): void => {
            const name = this.#repoEntry.text.trim();
            if (!isRepoName(name)) {
                repoError.show(t.settings.github.repoFormat);
                return;
            }
            this.#repoEntry.text = '';
            if (!settings.githubRepos.includes(name)) settings.githubRepos = [...settings.githubRepos, name];
        };
        this.#repoEntry.clutter_text.connect('activate', addRepo);
        const add = row('frodo-github-repo-add');
        add.add_child(this.#repoEntry);
        add.add_child(textButton(t.settings.add, addRepo));
        this.#repoBox.add_child(this.#chips.actor);
        this.#repoBox.add_child(add);
        this.#repoBox.add_child(repoError.actor);
        this.actor.add_child(
            group(t.settings.github.repositories, [
                line(
                    t.settings.github.follow,
                    this.#scopeHint,
                    bindings.choice(options(GITHUB_SCOPES, t.settings.github.scopes), 'githubScope'),
                ),
                this.#repoBox,
                line(
                    t.settings.github.checkEvery,
                    null,
                    bindings.numbers(numberOptions(GITHUB_POLL_MINUTES, t.format.minutes), 'githubPollMinutes').actor,
                ),
            ]),
        );

        this.actor.add_child(
            group(
                t.settings.github.alertWhen,
                GITHUB_ALERT_KINDS.map(id => {
                    const {label: text, hint} = t.settings.github.alerts[id];
                    return line(
                        text,
                        hint,
                        bindings.switch(
                            text,
                            () => settings.githubAlerts.includes(id),
                            checked => {
                                settings.githubAlerts = checked
                                    ? [...settings.githubAlerts, id]
                                    : settings.githubAlerts.filter(kind => kind !== id);
                            },
                            ['github-alerts'],
                        ),
                    );
                }),
            ),
        );

        this.actor.add_child(
            group(t.settings.github.whereToAlert, [
                bindings.toggleLine(t.settings.github.onPill, t.settings.github.onPillHint, 'githubPill'),
                bindings.toggleLine(t.settings.github.onNotifications, t.settings.github.onNotificationsHint, 'githubNotify'),
                bindings.toggleLine(t.settings.github.badge, t.settings.github.badgeHint, 'githubBadge'),
            ]),
        );

        bindings.add(() => {
            keepFocus(
                () => [this.#removes, [this.#repoEntry]],
                () => {
                    this.#sync();
                },
            );
        }, ['github-enabled', 'github-auth', 'github-scope', 'github-repos']);
        this.#disposables.add(
            github.on('changed', () => {
                this.#syncAccount();
            }),
        );
    }

    #sync(): void {
        const {settings} = this.#deps;
        this.#authHint.text = t.settings.github.authHints[settings.githubAuth];
        this.#disconnectQuestion.text = t.settings.github.disconnectQuestion[settings.githubAuth];
        this.#tokenBox.visible = settings.githubAuth === 'token';
        const listed = settings.githubScope === 'list';
        const chosen = settings.githubRepos.length;
        this.#scopeHint.text = !listed
            ? t.settings.github.allHint
            : chosen === 0
              ? t.settings.github.noneChosen
              : t.settings.github.chosen(chosen);
        this.#repoBox.visible = listed;
        this.#syncRepos();
        this.#syncAccount();
    }

    #syncRepos(): void {
        const {settings} = this.#deps;
        this.#removes = [];
        const chips = settings.githubRepos.map(name => {
            const chip = row('frodo-github-repo-chip');
            chip.x_expand = false;
            chip.add_child(label(name, 'frodo-mono frodo-github-repo-name'));
            const remove = iconButton(
                frodoIcon('close'),
                t.settings.github.stopFollowing(name),
                () => {
                    settings.githubRepos = settings.githubRepos.filter(other => other !== name);
                },
                'ghost',
                32,
            );
            this.#removes.push(remove);
            chip.add_child(remove);
            return chip;
        });
        this.#chips.setItems(chips);
    }

    #syncAccount(): void {
        const {settings, github} = this.#deps;
        const status = settings.githubEnabled ? github.status : 'disabled';
        const connected = status !== 'disabled' && status !== 'signed-out';
        this.#account.text = github.login ?? 'GitHub';
        this.#avatar.text = initials(github.login ?? 'GitHub');
        this.#connect.visible = !connected;
        this.#disconnect.visible = connected;
        if (!connected) this.#disconnectAsk.visible = false;
        this.#accountSub.text = accountText(status, settings.githubAuth);
        this.#accountSub.style_class = `frodo-settings-subtitle ${ACCOUNT_TONE[status] ?? ''}`;
    }

    destroy(): void {
        this.#disposables.dispose();
        this.actor.destroy();
    }
}
