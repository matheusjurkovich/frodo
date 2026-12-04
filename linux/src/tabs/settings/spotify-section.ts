import type St from 'gi://St';
import {Disposables} from '../../shared/disposables.js';
import {runBusy, setButtonText, textButton} from '../../shared/ui/buttons.js';
import {column, label, row, wrappedLabel} from '../../shared/ui/layout.js';
import {SegmentBar} from '../../shared/ui/segment-bar.js';
import {PLAYER_NOTE, REMOVE_QUESTION, STATUS_TEXT} from './spotify-section.const.js';
import type {SpotifySectionDependencies} from './spotify-section.types.js';
import {group, line} from './settings-rows.js';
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
    readonly #avatar = label('', 'frodo-github-avatar');
    readonly #account = label('', 'frodo-settings-text frodo-settings-line-strong');
    readonly #status = wrappedLabel('', 'frodo-settings-subtitle');
    readonly #button: St.Button;
    readonly #progress = new SegmentBar();
    readonly #removeAsk: St.BoxLayout;

    constructor(deps: SpotifySectionDependencies) {
        this.#deps = deps;
        const {spotify, librespot} = deps;
        this.#button = textButton('Instalar', () => {
            this.#onButton();
        });
        this.#removeAsk = confirmRow(
            REMOVE_QUESTION,
            'Remover',
            () => {
                this.#removeAsk.visible = false;
                void librespot.remove();
            },
            () => {
                this.#removeAsk.visible = false;
            },
        );
        this.#progress.actor.visible = false;
        const accountLine = line(this.#account, this.#status, this.#button);
        accountLine.insert_child_at_index(this.#avatar, 0);
        this.actor.add_child(
            group('Conta', [accountLine, this.#progress.actor, this.#removeAsk, wrappedLabel(PLAYER_NOTE, 'frodo-settings-hint')]),
        );
        for (const source of [spotify, librespot]) {
            this.#disposables.add(
                source.on('changed', () => {
                    this.#sync();
                }),
            );
        }
        librespot.refresh();
        spotify.ensureAccount();
        this.#sync();
    }

    #onButton(): void {
        const {librespot, spotify} = this.#deps;
        switch (librespot.status) {
            case 'missing':
                runBusy(this.#button, () => librespot.install());
                return;
            case 'signed-out':
                spotify.connect();
                return;
            case 'authenticating':
                spotify.cancelConnect();
                return;
            default:
                if (librespot.removable) this.#removeAsk.visible = !this.#removeAsk.visible;
        }
    }

    #sync(): void {
        const {librespot, spotify} = this.#deps;
        const status = librespot.status;
        const name = spotify.account?.name ?? null;
        this.#account.text = name ?? 'Spotify';
        this.#avatar.text = name === null ? '?' : name.slice(0, 2).toUpperCase();
        const texts: Record<typeof status, string> = {
            missing: STATUS_TEXT.missing,
            installing: STATUS_TEXT.installing,
            unsupported: STATUS_TEXT.unsupported,
            'signed-out': STATUS_TEXT.signedOut,
            authenticating: STATUS_TEXT.authenticating,
            ready: `${STATUS_TEXT.ready} · go-librespot ${librespot.version ?? 'do sistema'}`,
            running: `${STATUS_TEXT.ready} · go-librespot ${librespot.version ?? 'do sistema'}`,
            crashed: STATUS_TEXT.crashed,
            failed: STATUS_TEXT.failed,
        };
        this.#status.text = librespot.error && status !== 'unsupported' ? `${texts[status]} · ${librespot.error}` : texts[status];
        const buttons: Partial<Record<typeof status, string>> = {
            missing: 'Instalar',
            'signed-out': 'Entrar',
            authenticating: 'Cancelar',
        };
        const text = buttons[status] ?? (librespot.removable ? 'Remover' : null);
        this.#button.visible = text !== null && status !== 'installing' && status !== 'unsupported';
        if (text !== null) setButtonText(this.#button, text);
        this.#progress.actor.visible = status === 'installing';
        this.#progress.segments = [{fraction: librespot.progress, styleClass: 'frodo-media-fill'}];
        if (!librespot.removable) this.#removeAsk.visible = false;
    }

    destroy(): void {
        this.#disposables.dispose();
        this.#progress.actor.destroy();
        this.actor.destroy();
    }
}
