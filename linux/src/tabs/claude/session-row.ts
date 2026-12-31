import Clutter from 'gi://Clutter';
import Pango from 'gi://Pango';
import St from 'gi://St';
import type {SessionStats} from '../../features/claude/claude-index.types.js';
import {contextUsage, sessionMeta, sessionStep, stepLabel, toolLabel} from '../../features/claude/claude-sessions.js';
import type {DiffStat, PendingRequest, SessionState, SessionStatus} from '../../features/claude/claude-sessions.types.js';
import {formatTokens, percentLabel} from '../../shared/format.js';
import type {Disposer} from '../../shared/disposables.types.js';
import {contentButton, setButtonText, textButton} from '../../shared/ui/buttons.js';
import {column, grid, label, packGrid, row, wrappedLabel} from '../../shared/ui/layout.js';
import type {Component} from '../../shared/ui/lifecycle.types.js';
import {reveal, springEase} from '../../shared/ui/motion.js';
import {SPRING} from '../../shared/spring.const.js';
import {levelClass} from '../../shared/level.js';
import {SegmentBar} from '../../shared/ui/segment-bar.js';
import {frodoIcon} from '../../shared/ui/icons.js';
import {providerTile} from '../../shared/ui/provider-tile.js';
import {AI_PROVIDERS, PROVIDER_NAMES} from '../../shared/ai-provider.const.js';
import type {AiProvider} from '../../shared/ai-provider.types.js';
import {GRID_SPACING, STATUS_LABELS, FILL_TASKS} from './session-row.const.js';
import type {SessionRowActions, SessionRowView} from './session-row.types.js';

class Gauge {
    readonly actor = column('frodo-gauge');
    readonly #value = label('', 'frodo-gauge-value');
    readonly #note = label('', 'frodo-gauge-note');
    readonly #bar = new SegmentBar();

    constructor(name: string) {
        const title = label(name, 'frodo-gauge-name');
        title.x_expand = true;
        const top = row('frodo-gauge-top');
        top.add_child(title);
        top.add_child(this.#value);
        this.actor.add_child(top);
        this.actor.add_child(this.#bar.actor);
        this.actor.add_child(this.#note);
    }

    show(value: string, fraction: number, styleClass: string, note = ''): void {
        this.#value.text = value;
        this.#bar.segments = [{fraction, styleClass}];
        this.#note.text = note;
        this.#note.visible = note !== '';
    }
}

function field(name: string, value: Clutter.Actor): St.BoxLayout {
    const box = column('frodo-session-field');
    box.add_child(label(name, 'frodo-session-field-name'));
    box.add_child(value);
    return box;
}

export class SessionRow implements Component {
    readonly actor = column('frodo-session');
    readonly #header: St.Button;
    readonly #dot = new St.Widget({style_class: 'frodo-session-dot', y_align: Clutter.ActorAlign.START});
    readonly #repo = label('', 'frodo-session-repo');
    readonly #status = label('', 'frodo-session-status');
    readonly #meta = label('', 'frodo-session-meta');
    readonly #step = label('', 'frodo-session-step');
    readonly #caret = new St.Icon({gicon: frodoIcon('expand'), style_class: 'frodo-session-caret', y_align: Clutter.ActorAlign.START});
    readonly #request = column('frodo-session-request');
    readonly #requestTitle = wrappedLabel('', 'frodo-session-request-title');
    readonly #requestDetail = wrappedLabel('', 'frodo-session-last frodo-mono', Pango.WrapMode.WORD_CHAR);
    readonly #body = column('frodo-session-body');
    readonly #tasks = new Gauge('Tarefas');
    readonly #context = new Gauge('Contexto');
    readonly #warning = label('Contexto quase cheio. A conversa será compactada em breve.', 'frodo-session-warning');
    readonly #tokens = label('', 'frodo-session-field-value');
    readonly #tool = label('', 'frodo-session-field-value frodo-mono');
    readonly #added = label('', 'frodo-session-field-value frodo-mono frodo-diff-added');
    readonly #removed = label('', 'frodo-session-field-value frodo-mono frodo-diff-removed');
    readonly #fileCount = label('', 'frodo-session-field-value');
    readonly #gauges = grid(GRID_SPACING);
    readonly #facts = grid(GRID_SPACING);
    readonly #tokensField: St.BoxLayout;
    readonly #toolField: St.BoxLayout;
    readonly #filesField: St.BoxLayout;
    readonly #last = wrappedLabel('', 'frodo-session-last frodo-mono', Pango.WrapMode.WORD_CHAR);
    readonly #open: St.Button;
    readonly #pullRequest: St.Button;
    readonly #dismiss: St.Button;
    readonly #unpack: Disposer[] = [];
    readonly #tiles = new Map<AiProvider, St.Bin>();
    #pending: PendingRequest | null = null;
    #shown: SessionStatus | null = null;
    #expanded: boolean | null = null;

    constructor({toggle, focus, openPullRequest, dismiss, approve, deny}: SessionRowActions) {
        const top = row('frodo-session-top');
        this.#repo.x_expand = true;
        for (const provider of AI_PROVIDERS) {
            const tile = providerTile(provider, 20);
            tile.visible = false;
            this.#tiles.set(provider, tile);
            top.add_child(tile);
        }
        top.add_child(this.#repo);
        top.add_child(this.#status);
        const text = column('frodo-session-text');
        for (const child of [top, this.#meta, this.#step]) text.add_child(child);
        const content = row('frodo-session-content');
        content.add_child(this.#dot);
        content.add_child(text);
        content.add_child(this.#caret);
        this.#caret.set_pivot_point(0.5, 0.5);

        this.#header = contentButton('frodo-session-header', content, toggle, {x_expand: true});

        const denyButton = textButton(
            'Negar',
            () => {
                if (this.#pending) deny(this.#pending);
            },
            'ghost',
        );
        denyButton.add_style_class_name('frodo-session-deny');
        const approveButton = textButton(
            'Permitir uma vez',
            () => {
                if (this.#pending) approve(this.#pending);
            },
            'allow',
        );
        const decision = row('frodo-session-decision');
        decision.add_child(denyButton);
        decision.add_child(approveButton);
        for (const child of [this.#requestTitle, this.#requestDetail, decision]) this.#request.add_child(child);
        this.#request.visible = false;

        this.#pullRequest = textButton('Ver PR', openPullRequest, 'primary');
        this.#open = textButton('Abrir no terminal', focus);
        this.#dismiss = textButton('Tirar da lista', dismiss, 'ghost');
        const actions = row('frodo-session-actions');
        for (const button of [this.#pullRequest, this.#open, this.#dismiss]) actions.add_child(button);

        const diff = row('frodo-session-diff');
        diff.x_expand = false;
        for (const child of [this.#added, this.#removed, this.#fileCount]) diff.add_child(child);
        this.#tokensField = field('Tokens na sessão', this.#tokens);
        this.#toolField = field('Última ferramenta', this.#tool);
        this.#filesField = field('Arquivos alterados', diff);

        this.#unpack.push(packGrid(this.#gauges, [this.#tasks.actor, this.#context.actor], 2));
        this.#unpack.push(packGrid(this.#facts, [this.#tokensField, this.#filesField, this.#toolField], 2));
        for (const child of [this.#gauges, this.#warning, this.#facts, this.#last, actions]) this.#body.add_child(child);

        for (const child of [this.#header, this.#request, this.#body]) this.actor.add_child(child);
        this.#body.visible = false;
    }

    update({state, status, stats, expanded, diff, pending, canOpenPullRequest, canFocus, nowMs}: SessionRowView): void {
        this.#showStatus(status);
        this.#repo.text = state.repo;
        for (const [provider, tile] of this.#tiles) tile.visible = provider === state.provider;
        const meta = [PROVIDER_NAMES[state.provider], sessionMeta(state, stats, status, nowMs)].filter(Boolean).join(' · ');
        this.#meta.text = meta;
        this.#meta.visible = meta !== '';
        this.#showRequest(pending, state.provider);
        const step = sessionStep(state.step, status, pending !== null);
        this.#step.text = step;
        this.#step.visible = step !== '' && !expanded;
        this.#header.accessible_name = `${state.repo}, ${STATUS_LABELS[status]}`;
        if (expanded) this.#updateBody(state, status, stats, diff, pending, canOpenPullRequest, canFocus);
        this.#showExpanded(expanded);
    }

    #showRequest(pending: PendingRequest | null, provider: AiProvider): void {
        this.#pending = pending;
        this.#request.visible = pending !== null;
        if (!pending) return;
        this.#requestTitle.text = `O ${PROVIDER_NAMES[provider]} quer usar ${toolLabel(pending.tool)}`;
        this.#requestDetail.text = pending.detail ?? '';
        this.#requestDetail.visible = pending.detail !== undefined;
    }

    #showStatus(status: SessionStatus): void {
        if (status === this.#shown) return;
        for (const widget of [this.#dot, this.#status]) {
            if (this.#shown) widget.remove_style_class_name(`frodo-status-${this.#shown}`);
            widget.add_style_class_name(`frodo-status-${status}`);
        }
        this.#shown = status;
        this.#status.text = STATUS_LABELS[status];
    }

    #showExpanded(expanded: boolean): void {
        if (expanded === this.#expanded) return;
        this.#expanded = expanded;
        if (expanded) this.actor.add_style_class_name('frodo-session-open');
        else this.actor.remove_style_class_name('frodo-session-open');
        springEase(this.#caret, {rotationAngleZ: expanded ? 180 : 0}, SPRING);
        reveal(this.#body, expanded);
    }

    #updateBody(
        state: SessionState,
        status: SessionStatus,
        stats: SessionStats | null,
        diff: DiffStat | null,
        pending: PendingRequest | null,
        canOpenPullRequest: () => boolean,
        canFocus: () => boolean,
    ): void {
        const todos = stats?.todos ?? null;
        this.#tasks.actor.visible = todos !== null && todos.total > 0;
        if (todos && todos.total > 0) this.#tasks.show(`${todos.done} de ${todos.total}`, todos.done / todos.total, FILL_TASKS);

        const usage = stats ? contextUsage(stats.contextTokens) : null;
        this.#context.actor.visible = usage !== null;
        this.#gauges.visible = this.#tasks.actor.visible || this.#context.actor.visible;
        this.#warning.visible = usage?.warn ?? false;
        const fill = `frodo-fill-${state.provider}`;
        if (usage)
            this.#context.show(
                percentLabel(usage.fraction * 100),
                usage.fraction,
                usage.warn ? `${fill} ${levelClass('warn')}` : fill,
                usage.text,
            );

        this.#tokensField.visible = stats !== null;
        if (stats) this.#tokens.text = formatTokens(stats.tokens);
        this.#filesField.visible = diff !== null;
        if (diff) {
            this.#added.text = `+${diff.added}`;
            this.#removed.text = `−${diff.removed}`;
            this.#fileCount.text = `· ${diff.files} ${diff.files === 1 ? 'arquivo' : 'arquivos'}`;
        }
        this.#toolField.visible = state.tool !== null && state.tool !== '';
        this.#facts.visible = this.#tokensField.visible || this.#filesField.visible || this.#toolField.visible;
        this.#tool.text = toolLabel(state.tool ?? '');
        this.#last.visible = state.step !== '' && pending === null;
        this.#last.text = stepLabel(state.step);

        const found = canFocus();
        setButtonText(this.#open, found ? 'Abrir no terminal' : 'Janela não encontrada');
        this.#open.set({reactive: found, can_focus: found});
        this.#pullRequest.visible = status === 'done' && canOpenPullRequest();
        this.#dismiss.visible = status === 'idle';
    }

    destroy(): void {
        for (const dispose of this.#unpack) dispose();
        this.actor.destroy();
    }
}
