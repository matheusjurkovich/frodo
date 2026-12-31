import Clutter from 'gi://Clutter';
import St from 'gi://St';
import {initials, isRepoName} from '../../features/github/github.js';
import {plural} from '../../shared/i18n/plural.js';
import {Disposables} from '../../shared/disposables.js';
import {iconButton, textButton} from '../../shared/ui/buttons.js';
import {frodoIcon} from '../../shared/ui/icons.js';
import {column, label, row, wrappedLabel} from '../../shared/ui/layout.js';
import {confirmRow} from './confirm-row.js';
import {keepFocus} from './keep-focus.js';
import {
    ACCOUNT_TEXT,
    ACCOUNT_TONE,
    ALERT_ROWS,
    AUTH_HINTS,
    AUTH_OPTIONS,
    DISCONNECT_QUESTION,
    POLL_OPTIONS,
    SCOPE_OPTIONS,
    SIGNED_OUT_TEXT,
} from './github-section.const.js';
import type {GitHubSectionDependencies} from './github-section.types.js';
import {Bindings, fieldError, group, itemWrap, line, named} from './settings-rows.js';
import type {SettingsSection} from './settings-rows.types.js';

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
        'Token de acesso do GitHub',
    );
    readonly #scopeHint = wrappedLabel('', 'frodo-settings-subtitle');
    readonly #chips = itemWrap('frodo-github-repo-chips');
    readonly #repoEntry = named(
        new St.Entry({style_class: 'frodo-entry', hint_text: 'dono/repositório', can_focus: true, x_expand: true}),
        'Repositório para acompanhar',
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

        this.#connect = textButton('Conectar', () => {
            if (settings.githubEnabled) void github.refresh();
            else github.connect();
        });
        this.#disconnect = textButton('Desconectar', () => {
            this.#disconnectAsk.visible = !this.#disconnectAsk.visible;
        });
        this.#disconnectAsk = confirmRow(this.#disconnectQuestion, 'Desconectar', () => {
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
                    tokenError.show('Não deu para salvar no chaveiro do GNOME. Desbloqueie o chaveiro e tente de novo.');
                },
            );
        };
        this.#token.clutter_text.connect('activate', saveToken);
        const tokenRow = row('frodo-github-token');
        tokenRow.add_child(this.#token);
        tokenRow.add_child(textButton('Salvar no chaveiro', saveToken, 'primary'));
        this.#tokenBox.add_child(tokenRow);
        this.#tokenBox.add_child(tokenError.actor);

        this.actor.add_child(
            group('Conta', [
                accountLine,
                this.#disconnectAsk,
                line('Como conecta', this.#authHint, bindings.choice(AUTH_OPTIONS, 'githubAuth')),
                this.#tokenBox,
            ]),
        );

        const repoError = fieldError(this.#repoEntry);
        const addRepo = (): void => {
            const name = this.#repoEntry.text.trim();
            if (!isRepoName(name)) {
                repoError.show('Use o formato dono/repositório.');
                return;
            }
            this.#repoEntry.text = '';
            if (!settings.githubRepos.includes(name)) settings.githubRepos = [...settings.githubRepos, name];
        };
        this.#repoEntry.clutter_text.connect('activate', addRepo);
        const add = row('frodo-github-repo-add');
        add.add_child(this.#repoEntry);
        add.add_child(textButton('Adicionar', addRepo));
        this.#repoBox.add_child(this.#chips.actor);
        this.#repoBox.add_child(add);
        this.#repoBox.add_child(repoError.actor);
        this.actor.add_child(
            group('Repositórios', [
                line('Acompanhar', this.#scopeHint, bindings.choice(SCOPE_OPTIONS, 'githubScope')),
                this.#repoBox,
                line('Verificar a cada', null, bindings.numbers(POLL_OPTIONS, 'githubPollMinutes').actor),
            ]),
        );

        this.actor.add_child(
            group(
                'Alertar quando',
                ALERT_ROWS.map(({id, label: text, sub}) =>
                    line(
                        text,
                        sub,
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
                    ),
                ),
            ),
        );

        this.actor.add_child(
            group('Onde avisar', [
                bindings.toggleLine(
                    'Mostrar na pílula',
                    'Quando um alerta novo chega, a pílula mostra o PR por alguns segundos',
                    'githubPill',
                ),
                bindings.toggleLine('Mandar para Notificações', 'Fica na aba Notificações até você abrir o PR', 'githubNotify'),
                bindings.toggleLine('Contador na aba', 'Número de alertas ao lado do ícone do GitHub no cabeçalho', 'githubBadge'),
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
        this.#authHint.text = AUTH_HINTS[settings.githubAuth];
        this.#disconnectQuestion.text = DISCONNECT_QUESTION[settings.githubAuth];
        this.#tokenBox.visible = settings.githubAuth === 'token';
        const listed = settings.githubScope === 'list';
        const chosen = settings.githubRepos.length;
        this.#scopeHint.text = !listed
            ? 'PRs que você abriu e revisões pedidas a você, em qualquer repositório'
            : chosen === 0
              ? 'Nenhum repositório escolhido'
              : plural(chosen, 'repositório escolhido', 'repositórios escolhidos');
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
                `Parar de acompanhar ${name}`,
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
        this.#accountSub.text = status === 'signed-out' ? SIGNED_OUT_TEXT[settings.githubAuth] : ACCOUNT_TEXT[status];
        this.#accountSub.style_class = `frodo-settings-subtitle ${ACCOUNT_TONE[status] ?? ''}`;
    }

    destroy(): void {
        this.#disposables.dispose();
        this.actor.destroy();
    }
}
