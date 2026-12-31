import Gio from 'gi://Gio';
import Clutter from 'gi://Clutter';
import St from 'gi://St';
import {countByStatus, displayStatus, sessionsHint} from '../../features/claude/claude-sessions.js';
import type {DiffStat, SessionStatus} from '../../features/claude/claude-sessions.types.js';
import type {ClaudeSessions} from '../../features/claude/claude-sessions-service.js';
import type {ClaudeTranscripts} from '../../features/claude/claude-transcripts-service.js';
import type {IslandHandle} from '../../shared/island-handle.types.js';
import {Disposables} from '../../shared/disposables.js';
import {Timer} from '../../shared/timer.js';
import {card, cardHeading} from '../../shared/ui/card.js';
import {column, label, row, wrappedLabel} from '../../shared/ui/layout.js';
import type {Component} from '../../shared/ui/lifecycle.types.js';
import {swap} from '../../shared/ui/motion.js';
import {Segmented} from '../../shared/ui/segmented.js';
import type {AiProvider} from '../../shared/ai-provider.types.js';
import {AllowGuard} from '../../shared/allow-guard.js';
import {renderWhileMapped} from './render-while-mapped.js';
import {SessionRow} from './session-row.js';
import type {SessionRowActions} from './session-row.types.js';
import {ORDER, FILTERS, TICK_SECONDS} from './sessions-card.const.js';
import type {Entry, Filter} from './sessions-card.types.js';
import {t} from '../../shared/i18n/i18n.js';

function byUrgency(a: Entry, b: Entry): number {
    return (
        ORDER[a.status] - ORDER[b.status] || a.state.repo.localeCompare(b.state.repo) || a.state.sessionId.localeCompare(b.state.sessionId)
    );
}

function summary(total: number, working: number): string {
    return total === 0 ? '' : t.ai.sessionCount(total, working);
}

export class SessionsCard implements Component {
    readonly actor = card('frodo-sessions');
    readonly #sessions: ClaudeSessions;
    readonly #transcripts: ClaudeTranscripts;
    readonly #close: () => void;
    readonly #filters: Segmented<Filter>;
    readonly #summary = label('', 'frodo-sessions-summary');
    readonly #body = column('');
    readonly #list = column('frodo-sessions-list');
    readonly #empty = column('frodo-sessions-empty');
    readonly #emptyText = label('', 'frodo-empty-title');
    readonly #hint = wrappedLabel('', 'frodo-dim');
    readonly #rows = new Map<string, SessionRow>();
    readonly #disposables = new Disposables();
    readonly #tick = this.#disposables.own(new Timer());
    readonly #island: IslandHandle;
    readonly #guard = new AllowGuard();
    readonly #cancellable = new Gio.Cancellable();
    #selected: Filter = 'all';
    #provider: AiProvider | null = null;
    #expanded: string | null = null;
    #diff: {readonly id: string; readonly stat: DiffStat | null} | null = null;
    #diffStatus: SessionStatus | null = null;
    #hooked = false;

    constructor(sessions: ClaudeSessions, transcripts: ClaudeTranscripts, island: IslandHandle, close: () => void) {
        this.#island = island;
        this.#sessions = sessions;
        this.#transcripts = transcripts;
        this.#close = close;
        this.#filters = new Segmented(
            FILTERS.map(id => ({id, label: t.ai.filters[id]})),
            this.#selected,
            'frodo-filters',
            true,
        );

        const title = cardHeading(t.ai.sessions);
        title.x_expand = true;
        const header = row('frodo-sessions-header');
        header.add_child(title);
        header.add_child(this.#summary);

        for (const child of [this.#emptyText, this.#hint]) {
            child.x_align = Clutter.ActorAlign.CENTER;
            this.#empty.add_child(child);
        }

        this.actor.add_child(header);
        this.actor.add_child(this.#filters.actor);
        this.#body.add_child(this.#list);
        this.#body.add_child(this.#empty);
        this.actor.add_child(this.#body);

        this.#disposables.add(
            this.#filters.on('changed', filter => {
                const direction = FILTERS.indexOf(filter) > FILTERS.indexOf(this.#selected) ? 1 : -1;
                this.#selected = filter;
                swap(this.#body, direction, () => {
                    this.#render();
                });
            }),
        );
        this.#disposables.add(
            renderWhileMapped(
                this.actor,
                [callback => sessions.on('changed', callback), callback => transcripts.on('changed', callback)],
                () => {
                    this.#render();
                },
                {
                    start: () => {
                        transcripts.setWanted(true);
                        this.#tick.every(TICK_SECONDS, () => {
                            this.#reloadDiff();
                            this.#render();
                        });
                    },
                    stop: () => {
                        this.#tick.stop();
                        transcripts.setWanted(false);
                    },
                },
            ),
        );
        this.#render();
    }

    showProvider(provider: AiProvider | null): void {
        if (provider === this.#provider) return;
        this.#provider = provider;
        if (this.actor.mapped) this.#render();
    }

    #render(): void {
        const now = Date.now();
        const provider = this.#provider;
        const states = this.#sessions.sessions.filter(state => provider === null || state.provider === provider);
        const counts = countByStatus(states, now);
        this.#filters.setCounts(counts);
        this.#filters.actor.visible = states.length > 0;
        this.#summary.text = summary(counts.all, counts.working);

        if (this.#expanded !== null && !states.some(({sessionId}) => sessionId === this.#expanded)) this.#collapse();
        const shown = states
            .map((state): Entry => ({state, status: displayStatus(state, now)}))
            .filter(({status}) => this.#selected === 'all' || status === this.#selected)
            .sort(byUrgency);
        this.#syncRows(shown, now);

        const none = shown.length === 0;
        this.#list.visible = !none;
        this.#empty.visible = none;
        if (!none) return;
        this.#emptyText.text = states.length === 0 ? t.ai.noActiveSession : t.ai.noSessionInFilter;
        this.#hint.visible = states.length === 0;
        if (states.length > 0) return;
        this.#hint.text = sessionsHint(provider, this.#hooked);
        if (this.actor.mapped) void this.#checkHook();
    }

    async #checkHook(): Promise<void> {
        const provider = this.#provider;
        const hooked = await this.#sessions.hookReady(provider);
        if (this.#cancellable.is_cancelled() || provider !== this.#provider || hooked === this.#hooked) return;
        this.#hooked = hooked;
        if (this.actor.mapped) this.#render();
    }

    #syncRows(shown: readonly Entry[], nowMs: number): void {
        const ids = new Set(shown.map(({state}) => state.sessionId));
        for (const [id, existing] of this.#rows) {
            if (ids.has(id)) continue;
            existing.destroy();
            this.#rows.delete(id);
        }
        const places = shown.map(({state: {sessionId}}) => `${sessionId}:${this.#sessions.pendingFor(sessionId)?.key ?? ''}`);
        this.#guard.place([...places, this.#expanded ?? ''].join('|'), nowMs);
        const index = this.#transcripts.index;
        let canOpenPullRequest: boolean | null = null;
        shown.forEach(({state, status}, position) => {
            const id = state.sessionId;
            let current = this.#rows.get(id);
            if (!current) {
                current = new SessionRow(this.#actionsFor(id));
                this.#rows.set(id, current);
                this.#list.add_child(current.actor);
            }
            if (this.#list.get_child_at_index(position) !== current.actor) this.#list.set_child_at_index(current.actor, position);
            const expanded = this.#expanded === id;
            if (expanded) this.#followStatus(id, status);
            current.update({
                state,
                status,
                stats: state.provider === 'claude' ? index.session(id) : null,
                expanded,
                diff: expanded && this.#diff?.id === id ? this.#diff.stat : null,
                pending: this.#sessions.pendingFor(id),
                canOpenPullRequest: () => (canOpenPullRequest ??= this.#sessions.canOpenPullRequest()),
                canFocus: () => this.#sessions.canFocus(id),
                nowMs,
            });
        });
    }

    #actionsFor(id: string): SessionRowActions {
        return {
            toggle: () => {
                this.#toggle(id);
            },
            focus: () => {
                this.#close();
                this.#sessions.focus(id);
            },
            openPullRequest: () => {
                this.#close();
                this.#sessions.openPullRequest(id);
            },
            dismiss: () => {
                const focus = global.stage.key_focus;
                const position = focus ? this.#list.get_children().findIndex(child => child.contains(focus)) : -1;
                this.#sessions.dismiss(id);
                if (position < 0) return;
                const next = this.#list.get_child_at_index(Math.min(position, this.#list.get_n_children() - 1));
                if (next instanceof St.Widget) next.navigate_focus(null, St.DirectionType.TAB_FORWARD, false);
            },
            approve: request => {
                if (this.#guard.blocked(this.#island.hoverOpenedAt, Date.now())) return;
                this.#sessions.decide(request, 'allow');
            },
            deny: request => {
                if (this.#guard.blocked(null, Date.now())) return;
                this.#sessions.decide(request, 'deny');
            },
        };
    }

    #toggle(id: string): void {
        if (this.#expanded === id) {
            this.#collapse();
        } else {
            this.#expanded = id;
            this.#diff = null;
            void this.#loadDiff(id);
        }
        this.#render();
    }

    #collapse(): void {
        this.#expanded = null;
        this.#diff = null;
        this.#diffStatus = null;
    }

    #followStatus(id: string, status: SessionStatus): void {
        const previous = this.#diffStatus;
        this.#diffStatus = status;
        if (previous !== null && previous !== status) void this.#loadDiff(id);
    }

    #reloadDiff(): void {
        if (this.#expanded !== null) void this.#loadDiff(this.#expanded);
    }

    async #loadDiff(id: string): Promise<void> {
        const stat = await this.#sessions.diffStat(id);
        if (this.#cancellable.is_cancelled() || this.#expanded !== id) return;
        this.#diff = {id, stat};
        if (this.actor.mapped) this.#render();
    }

    destroy(): void {
        this.#cancellable.cancel();
        this.#disposables.dispose();
        for (const existing of this.#rows.values()) existing.destroy();
        this.#rows.clear();
        this.#filters.destroy();
        this.actor.destroy();
    }
}
