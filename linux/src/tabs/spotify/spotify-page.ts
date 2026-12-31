import Clutter from 'gi://Clutter';
import St from 'gi://St';
import type {SpotifyService} from '../../features/spotify/spotify-service.js';
import type {SoloistService} from '../../features/spotify/soloist-service.js';
import type {PlayTarget, SearchResults, SpotifyItem, SpotifyKind, SpotifyPlaylist} from '../../features/spotify/spotify.types.js';
import {formatDuration, nameInitials, playTargetFor} from '../../features/spotify/spotify.js';
import {Disposables} from '../../shared/disposables.js';
import {iconButton, setButtonText, textButton} from '../../shared/ui/buttons.js';
import {card, cardHeading, emptyState, gate} from '../../shared/ui/card.js';
import {FaultBanner} from '../../shared/ui/fault-banner.js';
import {frodoIcon} from '../../shared/ui/icons.js';
import {column, label, row, wrappedLabel} from '../../shared/ui/layout.js';
import {whileMapped} from '../../shared/ui/lifecycle.js';
import type {Component} from '../../shared/ui/lifecycle.types.js';
import {Segmented} from '../../shared/ui/segmented.js';
import {deviceHeading} from './device-heading.js';
import {DevicePicker} from './device-picker.js';
import type {DeviceChoice} from './device-picker.types.js';
import {NowPlayingCard} from './now-playing-card.js';
import {PlaylistList} from './playlist-list.js';
import {ResultRow} from './result-row.js';
import {SpotifySearch} from './spotify-search.js';
import {ACCOUNT_TONE, KINDS} from './spotify-page.const.js';
import type {SpotifyPageDependencies} from './spotify-page.types.js';
import {t} from '../../shared/i18n/i18n.js';

function deviceType(type: string): string {
    const names: Partial<Record<string, string>> = t.spotify.deviceTypes;
    return names[type] ?? t.spotify.otherDevice;
}

export class SpotifyPage implements Component {
    readonly actor = row('frodo-section frodo-spotify');
    readonly #spotify: SpotifyService;
    readonly #soloist: SoloistService;
    readonly #openSettings: () => void;
    readonly #disposables = new Disposables();
    readonly #live = new Disposables();
    readonly #search: SpotifySearch;
    readonly #note = label('', 'frodo-settings-subtitle');
    readonly #banner = new FaultBanner();
    readonly #entry = new St.Entry({
        style_class: 'frodo-entry frodo-spotify-search',
        hint_text: t.spotify.search,
        primary_icon: new St.Icon({gicon: frodoIcon('search'), style_class: 'frodo-spotify-search-icon'}),
        can_focus: true,
        x_expand: true,
    });
    readonly #clear = new St.Icon({
        gicon: frodoIcon('close'),
        style_class: 'frodo-spotify-search-clear',
        accessible_name: t.spotify.clearSearch,
        track_hover: true,
    });
    readonly #kinds = new Segmented<SpotifyKind>(
        KINDS.map(id => ({id, label: t.spotify.kinds[id]})),
        'track',
        'frodo-filters',
        true,
    );
    readonly #resultsBox = column('frodo-spotify-results');
    readonly #resultList = column('frodo-spotify-list');
    readonly #resultEmpty = emptyState(t.spotify.noResults);
    readonly #more: St.Button;
    readonly #playlists: PlaylistList;
    readonly #gate: St.BoxLayout;
    readonly #gateIcon = new St.Icon({gicon: frodoIcon('music')});
    readonly #gateTitle = wrappedLabel('', 'frodo-gate-title');
    readonly #gateBody = wrappedLabel('', 'frodo-gate-body');
    readonly #gatePrimary: St.Button;
    readonly #gateCancel: St.Button;
    readonly #gateStatus = wrappedLabel(t.spotify.loginExpires, 'frodo-settings-subtitle');
    readonly #now: NowPlayingCard;
    readonly #devices: DevicePicker;
    readonly #avatar = label('', 'frodo-github-avatar');
    readonly #accountName = label('', 'frodo-github-login');
    readonly #accountSub = wrappedLabel('', 'frodo-settings-subtitle');
    #rows: {item: SpotifyItem; row: ResultRow}[] = [];
    #rendered: SearchResults | null = null;
    #kind: SpotifyKind = 'track';
    #starting = false;
    #ready = false;

    constructor({spotify, soloist, island, actions}: SpotifyPageDependencies) {
        this.#spotify = spotify;
        this.#soloist = soloist;
        this.#openSettings = actions.openSettings;
        this.#search = this.#disposables.own(new SpotifySearch(spotify));
        this.#search.on('changed', () => {
            this.#onSearch();
        });

        const main = card('frodo-spotify-main');
        main.x_expand = true;
        main.y_align = Clutter.ActorAlign.START;
        const head = row('frodo-spotify-head');
        const heading = cardHeading('Spotify');
        heading.x_expand = true;
        heading.y_align = Clutter.ActorAlign.CENTER;
        this.#note.y_align = Clutter.ActorAlign.CENTER;
        head.add_child(heading);
        head.add_child(this.#note);

        this.#entry.connect('secondary-icon-clicked', () => {
            this.#entry.text = '';
        });
        this.#entry.clutter_text.connect('key-focus-in', () => {
            island.grabKeyboard(this.#entry.clutter_text);
        });
        this.#entry.clutter_text.connect('text-changed', () => {
            this.#syncClear();
            this.#search.type(this.#entry.text);
        });
        this.#entry.clutter_text.connect('activate', () => {
            void this.#search.run();
        });

        this.#disposables.add(
            this.#kinds.on('changed', kind => {
                this.#kind = kind;
                this.#renderResults();
            }),
        );
        this.#more = textButton(t.spotify.moreResults, () => {
            void this.#search.more(this.#kind);
        });
        this.#more.x_align = Clutter.ActorAlign.START;
        for (const child of [this.#kinds.actor, this.#resultList, this.#resultEmpty, this.#more]) this.#resultsBox.add_child(child);

        this.#playlists = new PlaylistList({
            spotify,
            play: target => this.#play(target),
            isPlaying: playlist => this.#isPlaylistPlaying(playlist),
        });

        this.#gatePrimary = textButton(
            t.spotify.gate.signedOut.primary,
            () => {
                this.#onGate();
            },
            'primary',
        );
        this.#gateCancel = textButton(t.common.cancel, () => {
            spotify.cancelConnect();
        });
        this.#gate = gate(this.#gateIcon, this.#gateTitle, this.#gateBody, [this.#gatePrimary, this.#gateCancel]);
        this.#gateStatus.x_align = Clutter.ActorAlign.CENTER;
        this.#gate.add_child(this.#gateStatus);

        for (const child of [head, this.#banner.actor, this.#entry, this.#resultsBox, this.#playlists.actor, this.#gate])
            main.add_child(child);

        const side = column('frodo-spotify-side');
        side.x_expand = false;
        side.y_align = Clutter.ActorAlign.START;
        this.#now = new NowPlayingCard({spotify, starting: () => this.#starting});
        this.#devices = new DevicePicker(
            island,
            () => this.#deviceChoices(),
            choice => {
                this.#choose(choice);
            },
        );
        const account = card('frodo-github-account-card');
        const accountRow = row('frodo-github-account');
        const who = column('frodo-github-who');
        who.x_expand = true;
        who.add_child(this.#accountName);
        who.add_child(this.#accountSub);
        this.#avatar.y_align = Clutter.ActorAlign.CENTER;
        accountRow.add_child(this.#avatar);
        accountRow.add_child(who);
        accountRow.add_child(
            iconButton(
                frodoIcon('gear'),
                t.spotify.settings,
                () => {
                    actions.openSettings();
                },
                'ghost',
                32,
            ),
        );
        account.add_child(accountRow);
        for (const child of [this.#now.actor, this.#devices.actor, account]) side.add_child(child);

        this.actor.add_child(main);
        this.actor.add_child(side);

        this.#disposables.add(
            whileMapped(
                this.actor,
                () => {
                    this.#live.add(spotify.watch());
                    soloist.refresh();
                    this.#sync();
                    this.#now.start();
                    for (const source of [spotify, soloist]) {
                        this.#live.add(
                            source.on('changed', () => {
                                this.#sync();
                            }),
                        );
                    }
                },
                () => {
                    this.#now.stop();
                    this.#live.dispose();
                },
            ),
        );
    }

    #onGate(): void {
        const status = this.#spotify.status;
        if (status === 'connecting') this.#spotify.reopenLogin();
        else if (status === 'no-client-id') this.#openSettings();
        else this.#spotify.connect();
    }

    #syncClear(): void {
        this.#entry.set_secondary_icon(this.#entry.text === '' ? null : this.#clear);
    }

    #onSearch(): void {
        this.#syncBanner();
        this.#syncMode();
        setButtonText(this.#more, this.#search.loadingMore ? t.spotify.loadingMore : t.spotify.moreResults);
        if (this.#search.results !== this.#rendered) this.#renderResults();
    }

    #rowFor(item: SpotifyItem): ResultRow {
        const meta = item.kind === 'track' ? formatDuration(item.durationMs) : '';
        const name = item.kind === 'track' ? `${item.title}, ${item.subtitle}` : item.title;
        return new ResultRow(
            {
                title: item.title,
                subtitle: item.subtitle,
                meta,
                imageUrl: item.imageUrl,
                round: item.kind === 'artist',
                accessibleName: t.spotify.playItem[item.kind](name),
            },
            () => this.#play(playTargetFor(item)),
        );
    }

    #renderResults(): void {
        for (const {row: item} of this.#rows) item.destroy();
        this.#rows = [];
        const results = this.#search.results;
        this.#rendered = results;
        if (results === null) return;
        this.#kinds.setCounts({
            track: results.total.track,
            artist: results.total.artist,
            album: results.total.album,
            playlist: results.total.playlist,
        });
        const items = results[this.#kind];
        for (const item of items) {
            const view = this.#rowFor(item);
            this.#rows.push({item, row: view});
            this.#resultList.add_child(view.actor);
        }
        this.#resultEmpty.visible = items.length === 0;
        this.#more.visible = items.length > 0 && items.length < results.total[this.#kind];
        this.#syncPlaying();
    }

    #isPlaylistPlaying(playlist: SpotifyPlaylist): boolean {
        return this.#spotify.player?.contextUri === playlist.uri;
    }

    #syncPlaying(): void {
        const player = this.#spotify.player;
        for (const {item, row: view} of this.#rows) {
            view.playing = item.kind === 'track' ? player?.item?.uri === item.uri : player?.contextUri === item.uri;
        }
        this.#playlists.syncPlaying();
    }

    #play(target: PlayTarget): Promise<unknown> {
        const local = !this.#spotify.devices.some(device => device.active);
        this.#starting = local;
        this.#now.sync();
        return this.#spotify.play(target).finally(() => {
            this.#starting = false;
            this.#now.sync();
        });
    }

    #deviceChoices(): DeviceChoice[] {
        const devices = this.#spotify.devices;
        const localName = this.#soloist.deviceName;
        const choices: DeviceChoice[] = devices.map(device => ({
            id: device.id,
            name: device.name === localName ? t.spotify.thisComputer : device.name,
            subtitle: device.active ? t.spotify.playingNow : deviceType(device.type),
            active: device.active,
        }));
        if (!devices.some(device => device.name === localName)) {
            choices.push({
                id: null,
                name: t.spotify.thisComputer,
                subtitle: this.#soloist.ready ? t.spotify.localPlayer : t.spotify.localPlayerSetup,
                active: false,
            });
        }
        return choices;
    }

    #choose(choice: DeviceChoice): void {
        if (choice.active) return;
        if (choice.id === null) {
            this.#starting = true;
            this.#now.sync();
            void this.#spotify.playLocal().finally(() => {
                this.#starting = false;
                this.#now.sync();
            });
            return;
        }
        void this.#spotify.transfer(choice.id);
    }

    #syncMode(): void {
        const ready = this.#spotify.status === 'ready' || this.#spotify.status === 'error';
        const {pending, query, results} = this.#search;
        const searching = ready && results !== null;
        this.#entry.visible = ready;
        this.#resultsBox.visible = searching;
        this.#playlists.actor.visible = ready && !searching;
        this.#gate.visible = !ready;
        this.#note.text = pending ? t.spotify.searching : searching ? t.spotify.resultsFor(query) : '';
        this.#note.visible = this.#note.text !== '';
        if (ready && !searching && !pending) void this.#playlists.load();
    }

    #sync(): void {
        const spotify = this.#spotify;
        const ready = spotify.status === 'ready' || spotify.status === 'error';
        if (ready !== this.#ready) {
            this.#ready = ready;
            if (!ready) {
                this.#playlists.reset();
                this.#entry.text = '';
            }
        }
        const gate =
            spotify.status === 'connecting'
                ? t.spotify.gate.connecting
                : spotify.status === 'no-client-id'
                  ? t.spotify.gate.noClientId
                  : t.spotify.gate.signedOut;
        this.#gateIcon.gicon = frodoIcon(spotify.status === 'connecting' ? 'app-window' : 'music');
        this.#gateTitle.text = gate.title;
        this.#gateBody.text = spotify.error ?? gate.body;
        setButtonText(this.#gatePrimary, gate.primary);
        this.#gateCancel.visible = spotify.status === 'connecting';
        this.#gateStatus.visible = spotify.status === 'connecting';
        this.#syncBanner();
        this.#syncClear();
        this.#syncMode();

        const name = spotify.account?.name ?? 'Spotify';
        this.#accountName.text = ready ? name : 'Spotify';
        this.#avatar.text = ready ? nameInitials(name) : '?';
        const reconnect = spotify.status === 'ready' && spotify.missingScopes().length > 0;
        this.#accountSub.text = spotify.error ?? (reconnect ? t.spotify.reconnectForLiked : t.spotify.account[spotify.status]);
        this.#accountSub.style_class = `frodo-settings-subtitle ${reconnect ? 'frodo-status-warn' : (ACCOUNT_TONE[spotify.status] ?? '')}`;

        const active = spotify.devices.find(device => device.active) ?? spotify.player?.device ?? null;
        this.#devices.show(deviceHeading(active?.name ?? null, this.#soloist.deviceName, this.#soloist.ready));
        this.#devices.actor.visible = ready;
        this.#now.actor.visible = ready;
        this.#now.sync();
        this.#syncPlaying();
    }

    #syncBanner(): void {
        const notice = this.#spotify.notice;
        if (notice !== null) {
            this.#banner.show({
                tone: 'warn',
                title: t.spotify.playFailed,
                body: notice,
                primary: {label: t.spotify.settings, run: this.#openSettings},
                secondary: {
                    label: t.common.close,
                    run: () => {
                        this.#spotify.dismissNotice();
                    },
                },
            });
            return;
        }
        const failed = this.#search.error;
        if (failed !== null) {
            this.#banner.show({
                tone: 'warn',
                title: t.spotify.searchFailed,
                body: failed,
                primary: {
                    label: t.common.retry,
                    run: () => {
                        void this.#search.run();
                    },
                },
                secondary: {
                    label: t.common.close,
                    run: () => {
                        this.#search.dismissError();
                    },
                },
            });
            return;
        }
        this.#banner.show(null);
    }

    destroy(): void {
        this.#banner.destroy();
        this.#live.dispose();
        this.#disposables.dispose();
        for (const {row: item} of this.#rows) item.destroy();
        this.#playlists.destroy();
        this.#now.destroy();
        this.#devices.destroy();
        this.actor.destroy();
    }
}
