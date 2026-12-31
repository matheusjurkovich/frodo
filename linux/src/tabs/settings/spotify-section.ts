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
    CLIENT_ID_TONE,
    COPIED_MS,
    IDLE_MINUTES,
    PLAYER_TONE,
    SAVED_KEY,
    SELF_EXPLAINED,
    SOLOIST_DASHBOARD_URL,
} from './spotify-section.const.js';
import {nextStep} from './spotify-section-step.js';
import type {SpotifySectionDependencies} from './spotify-section.types.js';
import {Bindings, group, line, named, numberOptions} from './settings-rows.js';
import type {SettingsSection} from './settings-rows.types.js';
import {t} from '../../shared/i18n/i18n.js';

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
            hint_text: t.settings.spotify.key,
            can_focus: true,
            x_expand: true,
        }),
        t.settings.spotify.key,
    );
    readonly #saveKey: St.Button;
    readonly #keyHint = wrappedLabel('', 'frodo-settings-subtitle');
    readonly #pairHint = wrappedLabel(t.settings.spotify.pairHint, 'frodo-spotify-pair');
    readonly #accountGroup: St.BoxLayout;
    readonly #playerGroup: St.BoxLayout;
    readonly #appGroup: St.BoxLayout;
    readonly #idleRow: St.BoxLayout;
    readonly #copy: St.Button;
    readonly #clientId = named(
        new St.Entry({
            style_class: 'frodo-entry frodo-mono frodo-entry-phrase',
            hint_text: t.settings.spotify.clientIdPlaceholder,
            can_focus: true,
            x_expand: true,
        }),
        t.settings.spotify.clientId,
    );
    readonly #saveClientId: St.Button;
    readonly #clientHint = wrappedLabel('', 'frodo-settings-subtitle');
    #triedInvalid = false;

    constructor(deps: SpotifySectionDependencies) {
        this.#deps = deps;
        const {settings, spotify, soloist} = deps;
        const bindings = new Bindings(this.#disposables, settings);

        this.#accountButton = textButton(t.settings.connect, () => {
            this.#onAccount();
        });
        this.#disconnectAsk = confirmRow(
            wrappedLabel(t.settings.spotify.disconnectQuestion, 'frodo-perf-confirm-text'),
            t.settings.disconnect,
            () => {
                void spotify.disconnect();
            },
        );
        const accountLine = line(this.#account, this.#accountSub, this.#accountButton);
        accountLine.insert_child_at_index(this.#avatar, 0);
        this.#accountGroup = group(t.settings.account, [accountLine, this.#disconnectAsk]);
        this.actor.add_child(this.#accountGroup);

        this.#playerButton = textButton(t.settings.spotify.install, () => {
            this.#onPlayer();
        });
        this.#removeAsk = confirmRow(wrappedLabel(t.settings.spotify.removeQuestion, 'frodo-perf-confirm-text'), t.settings.remove, () => {
            void soloist.remove();
        });
        this.#progress.actor.visible = false;
        const playerLine = line(
            label(t.settings.spotify.player, 'frodo-settings-text frodo-settings-line-strong'),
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
        this.#saveKey = textButton(t.settings.save, saveKey);
        keyRow.add_child(this.#saveKey);
        keyRow.add_child(
            textButton(
                t.settings.openDashboard,
                () => {
                    Gio.AppInfo.launch_default_for_uri(SOLOIST_DASHBOARD_URL, null);
                },
                'ghost',
                frodoIcon('external'),
            ),
        );
        this.#keyBox.add_child(label(t.settings.spotify.key, 'frodo-settings-text'));
        this.#keyBox.add_child(keyRow);
        this.#keyBox.add_child(this.#keyHint);
        this.#playerBox.add_child(this.#keyBox);
        this.#playerBox.add_child(wrappedLabel(t.settings.spotify.playerNote, 'frodo-settings-hint frodo-spotify-note'));
        this.#idleRow = line(
            t.settings.spotify.idleOff,
            t.settings.spotify.idleOffHint,
            bindings.numbers(
                numberOptions(IDLE_MINUTES, minutes => (minutes < 60 ? t.format.minutes(minutes) : t.format.hours(minutes / 60))),
                'soloistIdleMinutes',
            ).actor,
        );
        this.#playerGroup = group(t.settings.spotify.playHere, [this.#playerBox, this.#idleRow]);
        this.actor.add_child(this.#playerGroup);

        const steps = line(
            wrappedLabel(t.settings.spotify.steps, 'frodo-settings-text'),
            null,
            textButton(
                t.settings.openDashboard,
                () => {
                    Gio.AppInfo.launch_default_for_uri(DASHBOARD_URL, null);
                },
                'control',
                frodoIcon('external'),
            ),
        );
        this.#copy = textButton(t.common.copy, () => {
            St.Clipboard.get_default().set_text(St.ClipboardType.CLIPBOARD, REDIRECT_URI);
            setButtonText(this.#copy, t.common.copied);
            this.#copiedTimer.once(COPIED_MS, () => {
                setButtonText(this.#copy, t.common.copy);
            });
        });
        const redirect = line(t.settings.spotify.redirect, label(REDIRECT_URI, 'frodo-settings-subtitle frodo-mono'), this.#copy);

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
        this.#saveClientId = textButton(t.settings.save, save);
        clientRow.add_child(this.#saveClientId);
        const clientBox = column('frodo-spotify-client');
        clientBox.add_child(label('Client ID', 'frodo-settings-text'));
        clientBox.add_child(clientRow);
        clientBox.add_child(this.#clientHint);
        this.#appGroup = group(t.settings.spotify.app, [steps, redirect, clientBox]);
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
        this.#accountSub.text =
            spotify.error ?? (reconnect ? t.settings.spotify.reconnectForLiked : t.settings.spotify.account[spotify.status]);
        const tone = spotify.error !== null ? 'danger' : reconnect ? 'warn' : ready ? 'ok' : 'idle';
        this.#accountSub.style_class = `frodo-settings-subtitle frodo-status-${tone}`;
        setButtonText(
            this.#accountButton,
            reconnect
                ? t.settings.reconnect
                : ready
                  ? t.settings.disconnect
                  : spotify.status === 'connecting'
                    ? t.common.cancel
                    : t.settings.connect,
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
        const version = soloist.version?.split(' ').slice(0, 2).join(' ') ?? t.settings.spotify.systemVersion;
        const names = t.settings.spotify.status;
        const texts: Record<typeof soloist.status, string> = {
            ...names,
            'no-key': names['no-key'](version),
            unpaired: names.unpaired(version),
            ready: names.ready(version),
            running: names.running(version),
            failed: soloist.removable ? names.failedReinstall : names.failed,
        };
        const status = soloist.status;
        const error = status === 'failed' ? (soloist.log.at(-1) ?? null) : SELF_EXPLAINED.includes(status) ? null : soloist.error;
        this.#playerStatus.text = error === null ? texts[status] : `${texts[status]} · ${error}`;
        this.#playerStatus.style_class = `frodo-settings-subtitle ${error === null ? (PLAYER_TONE[status] ?? '') : 'frodo-status-danger'}`;
        const buttons: Partial<Record<typeof status, string>> = {
            missing: t.settings.spotify.install,
            expired: t.settings.spotify.update,
            unpaired: t.settings.spotify.pair,
            pairing: t.common.cancel,
        };
        const text = buttons[status] ?? (soloist.removable ? t.settings.remove : null);
        this.#playerButton.visible = text !== null && status !== 'installing' && status !== 'unsupported';
        if (text !== null) setButtonText(this.#playerButton, text);
        this.#progress.actor.visible = status === 'installing';
        this.#progress.segments = [{fraction: soloist.progress, styleClass: 'frodo-media-fill'}];
        if (!soloist.removable) this.#removeAsk.visible = false;
        const installed = status !== 'missing' && status !== 'installing' && status !== 'unsupported';
        this.#keyBox.visible = installed;
        this.#keyHint.text = status === 'no-key' ? t.settings.spotify.keyEmpty : t.settings.spotify.keySaved;
        this.#key.hint_text = status === 'no-key' ? t.settings.spotify.key : SAVED_KEY;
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
        this.#clientHint.text = t.settings.spotify.clientIdHints[state];
        this.#clientHint.style_class = `frodo-settings-subtitle ${CLIENT_ID_TONE[state]}`;
    }

    destroy(): void {
        this.#disposables.dispose();
        this.#progress.actor.destroy();
        this.actor.destroy();
    }
}
