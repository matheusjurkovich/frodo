import Clutter from 'gi://Clutter';
import St from 'gi://St';
import type {SpotifyService} from '../../features/spotify/spotify-service.js';
import type {SoloistService} from '../../features/spotify/soloist-service.js';
import type {PlayTarget, SearchResults, SpotifyItem, SpotifyKind, SpotifyPlaylist} from '../../features/spotify/spotify.types.js';
import {formatDuration, nameInitials, playTargetFor} from '../../features/spotify/spotify.js';
import {Disposables} from '../../shared/disposables.js';
import {Timer} from '../../shared/timer.js';
import {iconButton, setButtonText, textButton} from '../../shared/ui/buttons.js';
import {card, cardHeading, emptyState} from '../../shared/ui/card.js';
import {FaultBanner} from '../../shared/ui/fault-banner.js';
import {frodoIcon} from '../../shared/ui/icons.js';
import {column, label, row, wrappedLabel} from '../../shared/ui/layout.js';
import {whileMapped} from '../../shared/ui/lifecycle.js';
import type {Component} from '../../shared/ui/lifecycle.types.js';
import {Segmented} from '../../shared/ui/segmented.js';
import {DevicePicker} from './device-picker.js';
import type {DeviceChoice} from './device-picker.types.js';
import {NowPlayingCard} from './now-playing-card.js';
import {PlaylistList} from './playlist-list.js';
import {ResultRow} from './result-row.js';
import {
    ACCOUNT_TEXT,
    ACCOUNT_TONE,
    DEVICE_TYPES,
    GATE,
    KIND_OPTIONS,
    LOADING_MORE,
    LOCAL_NAME,
    LOCAL_SETUP,
    LOCAL_SUB,
    LOGIN_EXPIRES,
    MIN_QUERY,
    MORE_RESULTS,
    NO_RESULTS,
    OTHER_DEVICE,
    PLAY_FAILED,
    PLAY_PREFIX,
    PLAYING_NOW,
    RECONNECT_TEXT,
    SEARCH_DELAY_MS,
    SEARCH_FAILED,
} from './spotify-page.const.js';
import type {SpotifyPageDependencies} from './spotify-page.types.js';

export class SpotifyPage implements Component {
    readonly actor = row('frodo-section frodo-spotify');
    readonly #spotify: SpotifyService;
    readonly #soloist: SoloistService;
    readonly #openSettings: () => void;
    readonly #disposables = new Disposables();
    readonly #live = new Disposables();
    readonly #searchTimer = this.#disposables.own(new Timer());
    readonly #note = label('', 'frodo-settings-subtitle');
    readonly #banner = new FaultBanner();
    #searchError: string | null = null;
    #dismissed: string | null = null;
    readonly #entry = new St.Entry({
        style_class: 'frodo-entry frodo-spotify-search',
        hint_text: 'Pesquisar músicas, artistas, álbuns e playlists',
        primary_icon: new St.Icon({gicon: frodoIcon('search'), style_class: 'frodo-spotify-search-icon'}),
        can_focus: true,
        x_expand: true,
    });
    readonly #clear = new St.Icon({
        gicon: frodoIcon('close'),
        style_class: 'frodo-spotify-search-clear',
        accessible_name: 'Limpar pesquisa',
        track_hover: true,
    });
    readonly #kinds = new Segmented<SpotifyKind>(KIND_OPTIONS, 'track', 'frodo-filters', true);
    readonly #resultsBox = column('frodo-spotify-results');
    readonly #resultList = column('frodo-spotify-list');
    readonly #resultEmpty = emptyState(NO_RESULTS);
    readonly #more: St.Button;
    readonly #playlists: PlaylistList;
    readonly #gate = column('frodo-spotify-gate');
    readonly #gateIcon = new St.Icon({gicon: frodoIcon('music')});
    readonly #gateTitle = wrappedLabel('', 'frodo-spotify-gate-title');
    readonly #gateBody = wrappedLabel('', 'frodo-spotify-gate-body');
    readonly #gatePrimary: St.Button;
    readonly #gateCancel: St.Button;
    readonly #gateStatus = wrappedLabel(LOGIN_EXPIRES, 'frodo-settings-subtitle');
    readonly #now: NowPlayingCard;
    readonly #devices: DevicePicker;
    readonly #avatar = label('', 'frodo-github-avatar');
    readonly #accountName = label('', 'frodo-github-login');
    readonly #accountSub = wrappedLabel('', 'frodo-settings-subtitle');
    #rows: {item: SpotifyItem; row: ResultRow}[] = [];
    #results: SearchResults | null = null;
    #query = '';
    #kind: SpotifyKind = 'track';
    #loadingMore = false;
    #starting = false;
    #ready = false;

    constructor({spotify, soloist, island, actions}: SpotifyPageDependencies) {
        this.#spotify = spotify;
        this.#soloist = soloist;
        this.#openSettings = actions.openSettings;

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
            this.#onQuery();
        });
        this.#entry.clutter_text.connect('activate', () => {
            this.#searchTimer.stop();
            void this.#search();
        });

        this.#disposables.add(
            this.#kinds.on('changed', kind => {
                this.#kind = kind;
                this.#renderResults();
            }),
        );
        this.#more = textButton(MORE_RESULTS, () => {
            void this.#loadMore();
        });
        this.#more.x_align = Clutter.ActorAlign.START;
        for (const child of [this.#kinds.actor, this.#resultList, this.#resultEmpty, this.#more]) this.#resultsBox.add_child(child);

        this.#playlists = new PlaylistList({
            spotify,
            play: target => this.#play(target),
            isPlaying: playlist => this.#isPlaylistPlaying(playlist),
        });

        this.#gatePrimary = textButton(
            GATE.signedOut.primary,
            () => {
                this.#onGate();
            },
            'primary',
        );
        this.#gateCancel = textButton('Cancelar', () => {
            spotify.cancelConnect();
        });
        const gateButtons = row('frodo-spotify-gate-buttons');
        gateButtons.add_child(this.#gatePrimary);
        gateButtons.add_child(this.#gateCancel);
        const gateTile = new St.Bin({style_class: 'frodo-tile-neutral frodo-spotify-gate-tile', child: this.#gateIcon});
        for (const child of [gateTile, this.#gateTitle, this.#gateBody, gateButtons, this.#gateStatus]) {
            child.x_align = Clutter.ActorAlign.CENTER;
            this.#gate.add_child(child);
        }

        for (const child of [head, this.#banner.actor, this.#entry, this.#resultsBox, this.#playlists.actor, this.#gate])
            main.add_child(child);

        const side = column('frodo-spotify-side');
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
                'Configurações do Spotify',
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

    #onQuery(): void {
        const query = this.#entry.text.trim();
        this.#syncClear();
        if (query.length < MIN_QUERY) {
            this.#searchTimer.stop();
            this.#spotify.cancelSearch();
            this.#query = '';
            this.#results = null;
            this.#syncMode();
            return;
        }
        this.#searchTimer.once(SEARCH_DELAY_MS, () => {
            void this.#search();
        });
    }

    async #search(): Promise<void> {
        const query = this.#entry.text.trim();
        if (query.length < MIN_QUERY) return;
        try {
            const results = await this.#spotify.search(query);
            if (results === null) return;
            this.#query = query;
            this.#results = results;
            this.#searchError = null;
            this.#syncBanner();
        } catch (error) {
            this.#searchError = error instanceof Error ? error.message : SEARCH_FAILED;
            this.#syncBanner();
            return;
        }
        this.#syncMode();
        this.#renderResults();
    }

    async #loadMore(): Promise<void> {
        const current = this.#results;
        if (current === null || this.#loadingMore) return;
        this.#loadingMore = true;
        setButtonText(this.#more, LOADING_MORE);
        const offset = current[this.#kind].length;
        try {
            const next = await this.#spotify.search(this.#query, offset);
            if (next === null || this.#results !== current) return;
            this.#results = {...current, [this.#kind]: [...current[this.#kind], ...next[this.#kind]]};
            this.#renderResults();
        } catch (error) {
            this.#searchError = error instanceof Error ? error.message : SEARCH_FAILED;
            this.#syncBanner();
        } finally {
            this.#loadingMore = false;
            setButtonText(this.#more, MORE_RESULTS);
        }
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
                accessibleName: `${PLAY_PREFIX[item.kind]} ${name}`,
            },
            () => this.#play(playTargetFor(item)),
        );
    }

    #renderResults(): void {
        for (const {row: item} of this.#rows) item.destroy();
        this.#rows = [];
        const results = this.#results;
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
            name: device.name === localName ? LOCAL_NAME : device.name,
            subtitle: device.active ? PLAYING_NOW : (DEVICE_TYPES[device.type] ?? OTHER_DEVICE),
            active: device.active,
        }));
        if (!devices.some(device => device.name === localName)) {
            choices.push({id: null, name: LOCAL_NAME, subtitle: this.#soloist.ready ? LOCAL_SUB : LOCAL_SETUP, active: false});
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
        const searching = ready && this.#results !== null;
        this.#entry.visible = ready;
        this.#resultsBox.visible = searching;
        this.#playlists.actor.visible = ready && !searching;
        this.#gate.visible = !ready;
        this.#note.text = searching ? `Resultados para “${this.#query}”` : '';
        this.#note.visible = this.#note.text !== '';
        if (ready && !searching) void this.#playlists.load();
    }

    #sync(): void {
        const spotify = this.#spotify;
        const ready = spotify.status === 'ready' || spotify.status === 'error';
        if (ready !== this.#ready) {
            this.#ready = ready;
            if (!ready) {
                this.#playlists.reset();
                this.#results = null;
                this.#entry.text = '';
            }
        }
        const gate =
            spotify.status === 'connecting' ? GATE.connecting : spotify.status === 'no-client-id' ? GATE.noClientId : GATE.signedOut;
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
        this.#accountSub.text = spotify.error ?? (reconnect ? RECONNECT_TEXT : ACCOUNT_TEXT[spotify.status]);
        this.#accountSub.style_class = `frodo-settings-subtitle ${reconnect ? 'frodo-status-warn' : (ACCOUNT_TONE[spotify.status] ?? '')}`;

        const active = spotify.devices.find(device => device.active) ?? spotify.player?.device ?? null;
        this.#devices.device = active === null || active.name === this.#soloist.deviceName ? LOCAL_NAME : active.name;
        this.#devices.actor.visible = ready;
        this.#now.actor.visible = ready;
        this.#now.sync();
        this.#syncPlaying();
    }

    #syncBanner(): void {
        const notice = this.#spotify.notice;
        if (notice !== null && notice !== this.#dismissed) {
            this.#banner.show({
                tone: 'warn',
                title: PLAY_FAILED,
                body: notice,
                primary: {label: 'Configurações do Spotify', run: this.#openSettings},
                secondary: {
                    label: 'Fechar',
                    run: () => {
                        this.#dismiss(notice);
                    },
                },
            });
            return;
        }
        const failed = this.#searchError;
        if (failed !== null) {
            this.#banner.show({
                tone: 'warn',
                title: SEARCH_FAILED,
                body: failed,
                primary: {
                    label: 'Tentar de novo',
                    run: () => {
                        void this.#search();
                    },
                },
                secondary: {
                    label: 'Fechar',
                    run: () => {
                        this.#dismiss(null);
                    },
                },
            });
            return;
        }
        this.#banner.show(null);
    }

    #dismiss(notice: string | null): void {
        if (notice === null) this.#searchError = null;
        else this.#dismissed = notice;
        this.#syncBanner();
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
