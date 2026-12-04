import Gio from 'gi://Gio';
import St from 'gi://St';
import {isValidClientId} from '../../features/spotify/spotify-auth.js';
import {DASHBOARD_URL, REDIRECT_URI} from '../../features/spotify/spotify-auth.const.js';
import {Disposables} from '../../shared/disposables.js';
import {Timer} from '../../shared/timer.js';
import {runBusy, setButtonText, textButton} from '../../shared/ui/buttons.js';
import {column, label, row, wrappedLabel} from '../../shared/ui/layout.js';
import {SegmentBar} from '../../shared/ui/segment-bar.js';
import {
    ACCOUNT_TEXT,
    CLIENT_ID_HINTS,
    COPIED_MS,
    DISCONNECT_QUESTION,
    IDLE_OPTIONS,
    PLAYER_HINTS,
    PLAYER_NOTE,
    PLAYER_OPTIONS,
    RECONNECT_TEXT,
    REMOVE_QUESTION,
    STEPS,
} from './spotify-section.const.js';
import type {SpotifySectionDependencies} from './spotify-section.types.js';
import {Bindings, group, line} from './settings-rows.js';
import type {SettingsSection} from './settings-rows.types.js';

function confirmRow(question: string, confirmText: string, onConfirm: () => void, onCancel: () => void): St.BoxLayout {
    const box = row('frodo-perf-confirm');
    const text = wrappedLabel(question, 'frodo-perf-confirm-text');
    text.x_expand = true;
    box.add_child(text);
    box.add_child(textButton('Cancelar', onCancel));
    box.add_child(textButton(confirmText, onConfirm, 'danger'));
    box.visible = false;
    return box;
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
    readonly #playerHint = wrappedLabel('', 'frodo-settings-subtitle');
    readonly #playerBox = column('frodo-spotify-player-box');
    readonly #playerStatus = wrappedLabel('', 'frodo-settings-subtitle');
    readonly #playerButton: St.Button;
    readonly #progress = new SegmentBar();
    readonly #removeAsk: St.BoxLayout;
    readonly #idleRow: St.BoxLayout;
    readonly #copy: St.Button;
    readonly #clientId = new St.Entry({
        style_class: 'frodo-entry frodo-mono',
        hint_text: '32 letras e números',
        can_focus: true,
        x_expand: true,
    });
    readonly #clientHint = wrappedLabel('', 'frodo-settings-subtitle');
    #triedInvalid = false;

    constructor(deps: SpotifySectionDependencies) {
        this.#deps = deps;
        const {settings, spotify, librespot} = deps;
        const bindings = new Bindings(this.#disposables, settings);

        this.#accountButton = textButton('Conectar', () => {
            this.#onAccount();
        });
        this.#disconnectAsk = confirmRow(
            DISCONNECT_QUESTION,
            'Desconectar',
            () => {
                this.#disconnectAsk.visible = false;
                void spotify.disconnect();
            },
            () => {
                this.#disconnectAsk.visible = false;
            },
        );
        const accountLine = line(this.#account, this.#accountSub, this.#accountButton);
        accountLine.insert_child_at_index(this.#avatar, 0);
        this.actor.add_child(group('Conta', [accountLine, this.#disconnectAsk]));

        this.#playerButton = textButton('Instalar', () => {
            this.#onPlayer();
        });
        this.#removeAsk = confirmRow(
            REMOVE_QUESTION,
            'Remover',
            () => {
                this.#removeAsk.visible = false;
                settings.spotifyPlayer = 'app';
                void librespot.remove();
            },
            () => {
                this.#removeAsk.visible = false;
            },
        );
        this.#progress.actor.visible = false;
        this.#playerBox.add_child(line('Player do frodo', this.#playerStatus, this.#playerButton));
        this.#playerBox.add_child(this.#progress.actor);
        this.#playerBox.add_child(this.#removeAsk);
        this.#playerBox.add_child(wrappedLabel(PLAYER_NOTE, 'frodo-settings-hint'));
        this.#idleRow = line(
            'Desligar o player sem uso depois de',
            'Pausado ou parado. Liga de novo no próximo play.',
            bindings.numbers(IDLE_OPTIONS, 'librespotIdleMinutes'),
        );
        this.actor.add_child(
            group('Tocar neste computador', [
                line('Tocar com', this.#playerHint, bindings.choice(PLAYER_OPTIONS, 'spotifyPlayer')),
                this.#playerBox,
                this.#idleRow,
            ]),
        );

        const steps = line(
            wrappedLabel(STEPS, 'frodo-settings-text'),
            null,
            textButton('Abrir o painel', () => {
                this.#open(DASHBOARD_URL);
            }),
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
        clientRow.add_child(textButton('Salvar', save, 'primary'));
        const clientBox = column('frodo-spotify-client');
        clientBox.add_child(label('Client ID', 'frodo-settings-text'));
        clientBox.add_child(clientRow);
        clientBox.add_child(this.#clientHint);
        this.actor.add_child(group('App do Spotify', [steps, redirect, clientBox]));

        bindings.add(() => {
            this.#sync();
        }, ['spotify-player', 'spotify-client-id']);
        for (const source of [spotify, librespot]) {
            this.#disposables.add(
                source.on('changed', () => {
                    this.#sync();
                }),
            );
        }
        librespot.refresh();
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
        const {librespot} = this.#deps;
        switch (librespot.status) {
            case 'missing':
                runBusy(this.#playerButton, () => librespot.install());
                return;
            case 'signed-out':
                void librespot.authenticate();
                return;
            case 'authenticating':
                librespot.cancelAuthenticate();
                return;
            default:
                if (librespot.removable) this.#removeAsk.visible = !this.#removeAsk.visible;
        }
    }

    #sync(): void {
        const {settings, spotify} = this.#deps;
        const name = spotify.account?.name ?? 'Spotify';
        const ready = spotify.status === 'ready' || spotify.status === 'error';
        this.#account.text = ready ? name : 'Spotify';
        this.#avatar.text = ready ? name.slice(0, 2).toUpperCase() : '?';
        const reconnect = spotify.status === 'ready' && spotify.missingScopes().length > 0;
        this.#accountSub.text = spotify.error ?? (reconnect ? RECONNECT_TEXT : ACCOUNT_TEXT[spotify.status]);
        setButtonText(
            this.#accountButton,
            reconnect ? 'Reconectar' : ready ? 'Desconectar' : spotify.status === 'connecting' ? 'Cancelar' : 'Conectar',
        );
        this.#accountButton.reactive = spotify.status !== 'no-client-id';
        this.#accountButton.opacity = spotify.status === 'no-client-id' ? 102 : 255;
        if (!ready) this.#disconnectAsk.visible = false;
        this.#playerHint.text = PLAYER_HINTS[settings.spotifyPlayer];
        this.#playerBox.visible = settings.spotifyPlayer === 'librespot';
        this.#idleRow.visible = settings.spotifyPlayer !== 'app';
        this.#syncPlayer();
        this.#syncClientHint();
    }

    #syncPlayer(): void {
        const {librespot} = this.#deps;
        const version = librespot.version ?? 'do sistema';
        const texts: Record<typeof librespot.status, string> = {
            missing: 'Não instalado',
            installing: 'Baixando e conferindo a assinatura…',
            unsupported: 'Sem player pronto para este processador',
            'signed-out': `Instalado · ${version} · falta entrar com a sua conta`,
            authenticating: 'Esperando o login no navegador…',
            ready: `Pronto · ${version} · desligado agora`,
            starting: 'Ligando o player…',
            running: `Pronto · ${version} · ligado agora`,
            crashed: 'O player parou · liga de novo no próximo play',
            failed: 'O player parou duas vezes seguidas',
            refused: 'O Spotify recusou este player na sua conta · tocando pelo app',
        };
        const status = librespot.status;
        this.#playerStatus.text = librespot.error && status !== 'unsupported' ? `${texts[status]} · ${librespot.error}` : texts[status];
        const buttons: Partial<Record<typeof status, string>> = {
            missing: 'Instalar',
            'signed-out': 'Entrar no player',
            authenticating: 'Cancelar',
        };
        const text = buttons[status] ?? (librespot.removable ? 'Remover' : null);
        this.#playerButton.visible = text !== null && status !== 'installing' && status !== 'unsupported';
        if (text !== null) setButtonText(this.#playerButton, text);
        this.#progress.actor.visible = status === 'installing';
        this.#progress.segments = [{fraction: librespot.progress, styleClass: 'frodo-media-fill'}];
        if (!librespot.removable) this.#removeAsk.visible = false;
    }

    #syncClientHint(): void {
        const {settings} = this.#deps;
        const draft = this.#clientId.text.trim();
        if (this.#triedInvalid && !isValidClientId(draft)) this.#clientHint.text = CLIENT_ID_HINTS.invalid;
        else if (settings.spotifyClientId !== '' && settings.spotifyClientId === draft) this.#clientHint.text = CLIENT_ID_HINTS.saved;
        else this.#clientHint.text = CLIENT_ID_HINTS.empty;
    }

    destroy(): void {
        this.#disposables.dispose();
        this.#progress.actor.destroy();
        this.actor.destroy();
    }
}
