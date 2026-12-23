import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import St from 'gi://St';
import {nameInitials} from '../../features/spotify/spotify.js';
import {isValidClientId} from '../../features/spotify/spotify-auth.js';
import {DASHBOARD_URL, REDIRECT_URI} from '../../features/spotify/spotify-auth.const.js';
import {Disposables} from '../../shared/disposables.js';
import {Timer} from '../../shared/timer.js';
import {runBusy, setButtonText, textButton} from '../../shared/ui/buttons.js';
import {frodoIcon} from '../../shared/ui/icons.js';
import {column, label, row, wrappedLabel} from '../../shared/ui/layout.js';
import {SegmentBar} from '../../shared/ui/segment-bar.js';
import {confirmRow} from './confirm-row.js';
import {
    ACCOUNT_TEXT,
    CLIENT_ID_HINTS,
    CLIENT_ID_TONE,
    COPIED_MS,
    DISCONNECT_QUESTION,
    IDLE_OPTIONS,
    KEY_HINTS,
    KEY_PLACEHOLDER,
    PAIR_HINT,
    PLAYER_NOTE,
    PLAYER_TONE,
    RECONNECT_TEXT,
    REMOVE_QUESTION,
    SELF_EXPLAINED,
    SOLOIST_DASHBOARD_URL,
    STEPS,
} from './spotify-section.const.js';
import {nextStep} from './spotify-section-step.js';
import type {SpotifySectionDependencies} from './spotify-section.types.js';
import {Bindings, group, line, named} from './settings-rows.js';
import type {SettingsSection} from './settings-rows.types.js';

function setPrimary(button: St.Button, primary: boolean): void {
    button.remove_style_class_name(primary ? 'frodo-button-control' : 'frodo-button-primary');
    button.add_style_class_name(primary ? 'frodo-button-primary' : 'frodo-button-control');
}

export class SpotifySection implements SettingsSection {
    readonly actor = column('frodo-settings-section');
    readonly #deps: SpotifySectionDependencies;
    readonly #disposables = new Disposables();
    readonly #copiedTimer = this.#disposables.own(new Timer());
    readonly #avatar = label('', 'frodo-github-avatar');
    readonly #account = label('', 'frodo-settings-text frodo-settings-line-strong');
    readonly #accountSub = wrappedLabel('', 'frodo-settings-subtitle');
    readonly #accountButton: St.Button;
    readonly #disconnectAsk: St.BoxLayout;
    readonly #playerBox = column('frodo-spotify-player-box');
    readonly #playerStatus = wrappedLabel('', 'frodo-settings-subtitle');
    readonly #playerButton: St.Button;
    readonly #progress = new SegmentBar('frodo-spotify-install');
    readonly #removeAsk: St.BoxLayout;
    readonly #keyBox = column('frodo-spotify-client');
    readonly #key = named(
        new St.Entry({
            style_class: 'frodo-entry frodo-mono frodo-entry-phrase',
            hint_text: KEY_PLACEHOLDER.empty,
            can_focus: true,
            x_expand: true,
        }),
        'Chave do Soloist',
    );
    readonly #saveKey: St.Button;
    readonly #keyHint = wrappedLabel('', 'frodo-settings-subtitle');
    readonly #pairHint = wrappedLabel(PAIR_HINT, 'frodo-spotify-pair');
    readonly #accountGroup: St.BoxLayout;
    readonly #playerGroup: St.BoxLayout;
    readonly #appGroup: St.BoxLayout;
    readonly #idleRow: St.BoxLayout;
    readonly #copy: St.Button;
    readonly #clientId = named(
        new St.Entry({
            style_class: 'frodo-entry frodo-mono frodo-entry-phrase',
            hint_text: '32 letras e números',
            can_focus: true,
            x_expand: true,
        }),
        'Client ID do Spotify',
    );
    readonly #saveClientId: St.Button;
    readonly #clientHint = wrappedLabel('', 'frodo-settings-subtitle');
    #triedInvalid = false;

    constructor(deps: SpotifySectionDependencies) {
        this.#deps = deps;
        const {settings, spotify, soloist} = deps;
        const bindings = new Bindings(this.#disposables, settings);

        this.#accountButton = textButton('Conectar', () => {
            this.#onAccount();
        });
        this.#disconnectAsk = confirmRow(wrappedLabel(DISCONNECT_QUESTION, 'frodo-perf-confirm-text'), 'Desconectar', () => {
            void spotify.disconnect();
        });
        const accountLine = line(this.#account, this.#accountSub, this.#accountButton);
        accountLine.insert_child_at_index(this.#avatar, 0);
        this.#accountGroup = group('Conta', [accountLine, this.#disconnectAsk]);
        this.actor.add_child(this.#accountGroup);

        this.#playerButton = textButton('Instalar', () => {
            this.#onPlayer();
        });
        this.#removeAsk = confirmRow(wrappedLabel(REMOVE_QUESTION, 'frodo-perf-confirm-text'), 'Remover', () => {
            void soloist.remove();
        });
        this.#progress.actor.visible = false;
        const playerLine = line(
            label('Player do frodo', 'frodo-settings-text frodo-settings-line-strong'),
            this.#playerStatus,
            this.#playerButton,
        );
        playerLine.insert_child_at_index(
            new St.Bin({
                style_class: 'frodo-tile-neutral',
                child: new St.Icon({gicon: frodoIcon('monitor')}),
                y_align: Clutter.ActorAlign.CENTER,
            }),
            0,
        );
        this.#playerBox.add_child(playerLine);
        this.#playerBox.add_child(this.#progress.actor);
        this.#playerBox.add_child(this.#removeAsk);
        this.#playerBox.add_child(this.#pairHint);
        this.#key.clutter_text.set_password_char('\u25cf');
        this.#key.clutter_text.connect('key-focus-in', () => {
            deps.grabKeyboard(this.#key.clutter_text);
        });
        const saveKey = (): void => {
            const value = this.#key.text.trim();
            if (value === '') return;
            this.#key.text = '';
            void soloist.setApiKey(value);
        };
        this.#key.clutter_text.connect('activate', saveKey);
        const keyRow = row('frodo-github-token');
        keyRow.add_child(this.#key);
        this.#saveKey = textButton('Salvar', saveKey);
        keyRow.add_child(this.#saveKey);
        keyRow.add_child(
            textButton(
                'Abrir o painel',
                () => {
                    this.#open(SOLOIST_DASHBOARD_URL);
                },
                'ghost',
                frodoIcon('external'),
            ),
        );
        this.#keyBox.add_child(label('Chave do Soloist', 'frodo-settings-text'));
        this.#keyBox.add_child(keyRow);
        this.#keyBox.add_child(this.#keyHint);
        this.#playerBox.add_child(this.#keyBox);
        this.#playerBox.add_child(wrappedLabel(PLAYER_NOTE, 'frodo-settings-hint frodo-spotify-note'));
        this.#idleRow = line(
            'Desligar o player sem uso depois de',
            'Pausado ou parado. Liga de novo no próximo play.',
            bindings.numbers(IDLE_OPTIONS, 'soloistIdleMinutes').actor,
        );
        this.#playerGroup = group('Tocar neste computador', [this.#playerBox, this.#idleRow]);
        this.actor.add_child(this.#playerGroup);

        const steps = line(
            wrappedLabel(STEPS, 'frodo-settings-text'),
            null,
            textButton(
                'Abrir o painel',
                () => {
                    this.#open(DASHBOARD_URL);
                },
                'control',
                frodoIcon('external'),
            ),
        );
        this.#copy = textButton('Copiar', () => {
            St.Clipboard.get_default().set_text(St.ClipboardType.CLIPBOARD, REDIRECT_URI);
            setButtonText(this.#copy, 'Copiado');
            this.#copiedTimer.once(COPIED_MS, () => {
                setButtonText(this.#copy, 'Copiar');
            });
        });
        const redirect = line('Endereço de retorno', label(REDIRECT_URI, 'frodo-settings-subtitle frodo-mono'), this.#copy);

        this.#clientId.text = settings.spotifyClientId;
        this.#clientId.clutter_text.connect('key-focus-in', () => {
            deps.grabKeyboard(this.#clientId.clutter_text);
        });
        this.#clientId.clutter_text.connect('text-changed', () => {
            this.#clientId.remove_style_pseudo_class('error');
            this.#syncClientHint();
        });
        const save = (): void => {
            const value = this.#clientId.text.trim();
            if (!isValidClientId(value)) {
                this.#triedInvalid = true;
                this.#clientId.add_style_pseudo_class('error');
                this.#syncClientHint();
                return;
            }
            this.#triedInvalid = false;
            settings.spotifyClientId = value;
            this.#syncClientHint();
        };
        this.#clientId.clutter_text.connect('activate', save);
        const clientRow = row('frodo-github-token');
        clientRow.add_child(this.#clientId);
        this.#saveClientId = textButton('Salvar', save);
        clientRow.add_child(this.#saveClientId);
        const clientBox = column('frodo-spotify-client');
        clientBox.add_child(label('Client ID', 'frodo-settings-text'));
        clientBox.add_child(clientRow);
        clientBox.add_child(this.#clientHint);
        this.#appGroup = group('App do Spotify', [steps, redirect, clientBox]);
        this.actor.add_child(this.#appGroup);

        bindings.add(() => {
            this.#sync();
        }, ['spotify-client-id']);
        for (const source of [spotify, soloist]) {
            this.#disposables.add(
                source.on('changed', () => {
                    this.#sync();
                }),
            );
        }
        soloist.refresh();
        spotify.ensureAccount();
    }

    #open(uri: string): void {
        try {
            Gio.AppInfo.launch_default_for_uri(uri, null);
        } catch {
            return;
        }
    }

    #onAccount(): void {
        const {spotify} = this.#deps;
        if (spotify.status === 'ready' && spotify.missingScopes().length > 0) spotify.connect();
        else if (spotify.status === 'ready' || spotify.status === 'error') this.#disconnectAsk.visible = !this.#disconnectAsk.visible;
        else if (spotify.status === 'connecting') spotify.cancelConnect();
        else spotify.connect();
    }

    #onPlayer(): void {
        const {soloist} = this.#deps;
        switch (soloist.status) {
            case 'missing':
            case 'expired':
                runBusy(this.#playerButton, () => soloist.install());
                return;
            case 'unpaired':
                void soloist.start();
                return;
            case 'pairing':
                void soloist.stop();
                return;
            default:
                if (soloist.removable) this.#removeAsk.visible = !this.#removeAsk.visible;
        }
    }

    #sync(): void {
        const {spotify} = this.#deps;
        const name = spotify.account?.name ?? 'Spotify';
        const ready = spotify.status === 'ready' || spotify.status === 'error';
        this.#account.text = ready ? name : 'Spotify';
        this.#avatar.text = ready ? nameInitials(name) : '?';
        const reconnect = spotify.status === 'ready' && spotify.missingScopes().length > 0;
        this.#accountSub.text = spotify.error ?? (reconnect ? RECONNECT_TEXT : ACCOUNT_TEXT[spotify.status]);
        const tone = spotify.error !== null ? 'danger' : reconnect ? 'warn' : ready ? 'ok' : 'idle';
        this.#accountSub.style_class = `frodo-settings-subtitle frodo-status-${tone}`;
        setButtonText(
            this.#accountButton,
            reconnect ? 'Reconectar' : ready ? 'Desconectar' : spotify.status === 'connecting' ? 'Cancelar' : 'Conectar',
        );
        this.#accountButton.reactive = spotify.status !== 'no-client-id';
        this.actor.set_child_above_sibling(this.#appGroup, ready ? this.#playerGroup : this.#accountGroup);
        if (!ready) this.#disconnectAsk.visible = false;
        this.#syncPlayer();
        this.#syncClientHint();
        const step = nextStep(spotify.status, this.#deps.soloist.status);
        setPrimary(this.#saveClientId, step === 'client-id');
        setPrimary(this.#accountButton, step === 'account');
        setPrimary(this.#playerButton, step === 'player');
        setPrimary(this.#saveKey, step === 'key');
    }

    #syncPlayer(): void {
        const {soloist} = this.#deps;
        const version = soloist.version?.split(' ').slice(0, 2).join(' ') ?? 'do sistema';
        const texts: Record<typeof soloist.status, string> = {
            missing: 'Não instalado',
            installing: 'Baixando do servidor do Spotify…',
            unsupported: 'Sem player pronto para este processador',
            'no-key': `Instalado · ${version} · falta a chave`,
            unpaired: `Instalado · ${version} · falta parear uma vez`,
            ready: `Pronto · ${version} · desligado agora`,
            starting: 'Ligando o player…',
            pairing: 'Esperando você escolher “frodo” no app do Spotify…',
            running: `Pronto · ${version} · ligado agora`,
            crashed: 'O player parou · liga de novo no próximo play',
            failed: `O player parou duas vezes seguidas.${soloist.removable ? ' Remova e instale de novo.' : ''}`,
            expired: 'A versão do player expirou. Toque em Atualizar.',
        };
        const status = soloist.status;
        const error = status === 'failed' ? (soloist.log.at(-1) ?? null) : SELF_EXPLAINED.includes(status) ? null : soloist.error;
        this.#playerStatus.text = error === null ? texts[status] : `${texts[status]} · ${error}`;
        this.#playerStatus.style_class = `frodo-settings-subtitle ${error === null ? (PLAYER_TONE[status] ?? '') : 'frodo-status-danger'}`;
        const buttons: Partial<Record<typeof status, string>> = {
            missing: 'Instalar',
            expired: 'Atualizar',
            unpaired: 'Parear',
            pairing: 'Cancelar',
        };
        const text = buttons[status] ?? (soloist.removable ? 'Remover' : null);
        this.#playerButton.visible = text !== null && status !== 'installing' && status !== 'unsupported';
        if (text !== null) setButtonText(this.#playerButton, text);
        this.#progress.actor.visible = status === 'installing';
        this.#progress.segments = [{fraction: soloist.progress, styleClass: 'frodo-media-fill'}];
        if (!soloist.removable) this.#removeAsk.visible = false;
        const installed = status !== 'missing' && status !== 'installing' && status !== 'unsupported';
        this.#keyBox.visible = installed;
        this.#keyHint.text = status === 'no-key' ? KEY_HINTS.empty : KEY_HINTS.saved;
        this.#key.hint_text = status === 'no-key' ? KEY_PLACEHOLDER.empty : KEY_PLACEHOLDER.saved;
        this.#pairHint.visible = status === 'unpaired' || status === 'pairing';
    }

    #syncClientHint(): void {
        const {settings} = this.#deps;
        const draft = this.#clientId.text.trim();
        const state =
            this.#triedInvalid && !isValidClientId(draft)
                ? 'invalid'
                : settings.spotifyClientId !== '' && settings.spotifyClientId === draft
                  ? 'saved'
                  : 'empty';
        this.#clientHint.text = CLIENT_ID_HINTS[state];
        this.#clientHint.style_class = `frodo-settings-subtitle ${CLIENT_ID_TONE[state]}`;
    }

    destroy(): void {
        this.#disposables.dispose();
        this.#progress.actor.destroy();
        this.actor.destroy();
    }
}
