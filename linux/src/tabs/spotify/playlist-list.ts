import Gio from 'gi://Gio';
import Clutter from 'gi://Clutter';
import Pango from 'gi://Pango';
import St from 'gi://St';
import {formatDuration, playlistNote, savedSubtitle} from '../../features/spotify/spotify.js';
import type {PlaylistTrack, PlayTarget, SavedTracks, SpotifyPlaylist} from '../../features/spotify/spotify.types.js';
import {contentButton, iconButton, runBusy, textButton} from '../../shared/ui/buttons.js';
import {emptyState} from '../../shared/ui/card.js';
import {frodoIcon} from '../../shared/ui/icons.js';
import {column, label, row, wrappedLabel} from '../../shared/ui/layout.js';
import type {Component} from '../../shared/ui/lifecycle.types.js';
import {Skeleton} from '../../shared/ui/skeleton.js';
import type {PlaylistListDependencies} from './playlist-list.types.js';
import {ResultRow} from './result-row.js';
import {SKELETON_ROWS} from './spotify-page.const.js';
import {t} from '../../shared/i18n/i18n.js';
import {formatNumber} from '../../shared/format.js';

export class PlaylistList implements Component {
    readonly actor = column('frodo-spotify-playlists');
    readonly #deps: PlaylistListDependencies;
    readonly #count = label('', 'frodo-settings-subtitle');
    readonly #list = column('frodo-spotify-list');
    readonly #empty = emptyState(t.spotify.noPlaylists);
    readonly #error = wrappedLabel('', 'frodo-github-error');
    readonly #skeleton = new Skeleton(SKELETON_ROWS, 'frodo-spotify-row frodo-spotify-skeleton');
    readonly #cancellable = new Gio.Cancellable();
    #rows: {playlist: SpotifyPlaylist; row: ResultRow}[] = [];
    #savedRow: ResultRow | null = null;
    #loaded = false;
    #loading = false;

    constructor(deps: PlaylistListDependencies) {
        this.#deps = deps;
        const head = row('frodo-spotify-head');
        const title = label(t.spotify.yourPlaylists, 'frodo-card-title');
        title.x_expand = true;
        head.add_child(title);
        head.add_child(this.#count);
        this.#empty.visible = false;
        this.#error.visible = false;
        this.#skeleton.actor.visible = false;
        for (const child of [
            head,
            this.#error,
            this.#skeleton.actor,
            this.#list,
            this.#empty,
            wrappedLabel(t.spotify.playlistsHint, 'frodo-settings-hint'),
        ])
            this.actor.add_child(child);
    }

    async load(): Promise<void> {
        if (this.#loaded || this.#loading) return;
        this.#loading = true;
        this.#skeleton.actor.visible = true;
        try {
            const [playlists, saved] = await Promise.all([
                this.#deps.spotify.playlists(),
                this.#deps.spotify.savedTracks().catch(() => null),
            ]);
            if (this.#cancellable.is_cancelled()) return;
            this.#loaded = true;
            this.#error.visible = false;
            this.#render(playlists, saved);
        } catch (error) {
            if (this.#cancellable.is_cancelled()) return;
            this.#error.text = error instanceof Error ? error.message : String(error);
            this.#error.visible = true;
        } finally {
            this.#loading = false;
            if (!this.#cancellable.is_cancelled()) this.#skeleton.actor.visible = false;
        }
    }

    reset(): void {
        this.#loaded = false;
        this.#clear();
    }

    syncPlaying(): void {
        for (const {playlist, row: item} of this.#rows) item.playing = this.#deps.isPlaying(playlist);
    }

    #clear(): void {
        this.#savedRow?.destroy();
        this.#savedRow = null;
        for (const {row: item} of this.#rows) item.destroy();
        this.#rows = [];
        this.#list.destroy_all_children();
    }

    #renderSaved(saved: SavedTracks | null): void {
        const entry = column('frodo-spotify-playlist');
        const line = row('frodo-spotify-playlist-line');
        const uris = saved?.tracks.map(track => track.uri) ?? [];
        const item = new ResultRow(
            {
                title: t.spotify.liked,
                subtitle: saved === null ? t.spotify.likedReconnect : savedSubtitle(saved.total),
                meta: '',
                imageUrl: null,
                round: false,
                accessibleName: t.spotify.playNamed(t.spotify.liked),
            },
            () => this.#deps.play({kind: 'tracks', uris}),
        );
        item.actor.set({reactive: uris.length > 0, can_focus: uris.length > 0});
        line.add_child(item.actor);
        const box = column('frodo-spotify-tracks');
        box.visible = false;
        if (saved !== null && saved.tracks.length > 0) {
            const toggle = this.#toggleButton(t.spotify.liked, box, () => {
                if (box.get_n_children() > 0) return;
                this.#fillTracks(box, saved.tracks, track => ({kind: 'tracks', uris, offsetUri: track.uri}), t.spotify.liked);
            });
            line.add_child(toggle);
        }
        entry.add_child(line);
        entry.add_child(box);
        this.#list.add_child(entry);
        this.#savedRow = item;
    }

    #toggleButton(title: string, box: St.BoxLayout, onOpen: () => void): St.Button {
        const toggle = iconButton(
            frodoIcon('expand'),
            t.spotify.showTracksOf(title),
            () => {
                const opening = !box.visible;
                box.visible = opening;
                const icon = toggle.child;
                if (icon instanceof St.Icon) icon.gicon = frodoIcon(opening ? 'collapse' : 'expand');
                toggle.accessible_name = opening ? t.spotify.hideTracksOf(title) : t.spotify.showTracksOf(title);
                if (opening) onOpen();
            },
            'ghost',
            32,
        );
        toggle.y_align = Clutter.ActorAlign.CENTER;
        return toggle;
    }

    #fillTracks(box: St.BoxLayout, tracks: readonly PlaylistTrack[], target: (track: PlaylistTrack) => PlayTarget, from: string): void {
        tracks.forEach((track, index) => {
            const content = row('frodo-spotify-track');
            const number = label(String(index + 1), 'frodo-spotify-row-meta frodo-mono');
            const name = label(track.artist ? `${track.title} · ${track.artist}` : track.title, 'frodo-spotify-track-title');
            name.clutter_text.ellipsize = Pango.EllipsizeMode.END;
            name.x_expand = true;
            const duration = label(formatDuration(track.durationMs), 'frodo-spotify-row-meta frodo-mono');
            for (const child of [number, name, duration]) content.add_child(child);
            const button = contentButton(
                'frodo-spotify-row',
                content,
                () => {
                    runBusy(button, () => this.#deps.play(target(track)));
                },
                {x_expand: true, accessible_name: t.spotify.playTrackOf(track.title, from)},
            );
            box.add_child(button);
        });
    }

    #render(playlists: readonly SpotifyPlaylist[], saved: SavedTracks | null): void {
        this.#clear();
        this.#count.text = t.spotify.playlists(playlists.length, formatNumber(playlists.length));
        this.#empty.visible = playlists.length === 0;
        this.#renderSaved(saved);
        for (const playlist of playlists) {
            const entry = column('frodo-spotify-playlist');
            const line = row('frodo-spotify-playlist-line');
            const item = new ResultRow(
                {
                    title: playlist.title,
                    subtitle: playlist.subtitle,
                    meta: '',
                    imageUrl: playlist.imageUrl,
                    round: false,
                    accessibleName: t.spotify.playItem.playlist(playlist.title),
                },
                () => this.#deps.play({kind: 'context', uri: playlist.uri}),
            );
            line.add_child(item.actor);
            const tracks = column('frodo-spotify-tracks');
            tracks.visible = false;
            if (this.#deps.spotify.canListItems(playlist)) {
                const toggle = this.#toggleButton(playlist.title, tracks, () => {
                    this.#loadItems(playlist, tracks, toggle);
                });
                line.add_child(toggle);
            }
            entry.add_child(line);
            entry.add_child(tracks);
            this.#list.add_child(entry);
            this.#rows.push({playlist, row: item});
        }
        this.syncPlaying();
    }

    #loadItems(playlist: SpotifyPlaylist, box: St.BoxLayout, toggle: St.Button): void {
        if (box.get_n_children() > 0) return;
        const note = (text: string): void => {
            box.add_child(wrappedLabel(text, 'frodo-spotify-row-subtitle frodo-spotify-tracks-note'));
        };
        const gone = (): boolean => !this.#rows.some(entry => entry.playlist === playlist);
        note(t.spotify.loadingTracks);
        void this.#deps.spotify.playlistItems(playlist).then(
            tracks => {
                if (gone()) return;
                box.destroy_all_children();
                this.#fillTracks(box, tracks, track => ({kind: 'context', uri: playlist.uri, offsetUri: track.uri}), playlist.title);
                const partial = playlistNote(playlist.trackCount, tracks.length);
                if (partial !== null) note(partial);
            },
            (error: unknown) => {
                if (gone()) return;
                box.destroy_all_children();
                const failed = column('frodo-spotify-tracks-note');
                failed.add_child(wrappedLabel(error instanceof Error ? error.message : String(error), 'frodo-github-error'));
                const retry = textButton(t.common.retry, () => {
                    if (retry.has_key_focus()) toggle.grab_key_focus();
                    box.destroy_all_children();
                    this.#loadItems(playlist, box, toggle);
                });
                retry.x_align = Clutter.ActorAlign.START;
                failed.add_child(retry);
                box.add_child(failed);
            },
        );
    }

    destroy(): void {
        this.#cancellable.cancel();
        this.#clear();
        this.#skeleton.destroy();
        this.actor.destroy();
    }
}
