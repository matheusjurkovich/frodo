import type {SessionStats} from './claude-index.types.js';
import {contextWindow, modelDisplayName} from './claude-transcript.js';
import {ellipsize, formatSpan, formatTokens} from '../../shared/format.js';
import {AI_PROVIDERS, isOneOf} from '../../settings/schema-values.js';
import {PROVIDER_NAMES} from '../../shared/ai-provider.const.js';
import type {AiProvider} from '../../shared/ai-provider.types.js';
import {
    EVENT_ALIASES,
    NOTIFICATION_ALIASES,
    DETAIL_KEYS,
    STEP_KEYS,
    IDLE_AFTER_MS,
    CONTEXT_WARN_FRACTION,
    PENDING_FILE,
    SUMMARY_CHARS,
    STEP_COMPACTING,
    STEP_THINKING,
} from './claude-sessions.const.js';
import {isRecord, optionalString, parseJson, text as nonEmpty} from '../../shared/json.js';
import type {HookEvent, SessionState, SessionStatus, ContextUsage, DiffStat, PendingRequest, Decision} from './claude-sessions.types.js';
import {t} from '../../shared/i18n/i18n.js';

function basename(path: string): string {
    return path.replace(/\/+$/, '').split('/').pop() ?? '';
}

export function parseHookEvent(text: string): HookEvent | null {
    const data = parseJson(text);
    if (!isRecord(data) || !isRecord(data.event)) return null;
    const {session_id: sessionId, cwd, hook_event_name: name} = data.event;
    if (typeof sessionId !== 'string' || sessionId === '' || typeof cwd !== 'string' || typeof name !== 'string') return null;
    const notificationType = optionalString(data.event.notification_type);
    return {
        provider: typeof data.provider === 'string' && isOneOf(AI_PROVIDERS, data.provider) ? data.provider : 'claude',
        sessionId,
        cwd,
        name: EVENT_ALIASES[name] ?? name,
        tool: optionalString(data.event.tool_name),
        input: isRecord(data.event.tool_input) ? data.event.tool_input : {},
        notificationType: notificationType === null ? null : (NOTIFICATION_ALIASES[notificationType] ?? notificationType),
        pid: typeof data.pid === 'number' && Number.isSafeInteger(data.pid) && data.pid > 0 ? data.pid : null,
    };
}

export function toolLabel(tool: string): string {
    const [prefix, server = '', ...name] = tool.split('__');
    return prefix === 'mcp' && name.length > 0 ? `${name.join('__')} (${server})` : tool;
}

export function stepFor(tool: string, input: Record<string, unknown>): string {
    for (const key of STEP_KEYS) {
        const value = input[key];
        if (typeof value !== 'string') continue;
        const detail = value.trim().split('\n')[0]?.trim() ?? '';
        if (detail === '') continue;
        return `${toolLabel(tool)} ${key.endsWith('_path') ? basename(detail) : detail}`;
    }
    return toolLabel(tool);
}

export function stepLabel(step: string): string {
    if (step === STEP_THINKING) return t.ai.thinking;
    return step === STEP_COMPACTING ? t.ai.compacting : step;
}

export function nextState(previous: SessionState | null, event: HookEvent, atMs: number): SessionState | null {
    const next = transition(previous, event, atMs);
    if (!next) return null;
    return {...next, since: previous?.status === next.status ? previous.since : atMs};
}

function transition(previous: SessionState | null, event: HookEvent, atMs: number): Omit<SessionState, 'since'> | null {
    if (event.name === 'SessionEnd') return null;
    const base = {
        provider: event.provider,
        sessionId: event.sessionId,
        cwd: event.cwd,
        repo: basename(event.cwd),
        pid: event.pid ?? previous?.pid ?? null,
        updatedAt: atMs,
    };
    const kept = {status: previous?.status ?? 'idle', tool: previous?.tool ?? null, step: previous?.step ?? ''} as const;
    const rested = {...kept, step: kept.tool === null ? '' : kept.step} as const;
    const tool = event.tool ?? '';
    switch (event.name) {
        case 'SessionStart':
            return {...base, status: 'idle', tool: null, step: ''};
        case 'UserPromptSubmit':
            return {...base, status: 'working', tool: null, step: STEP_THINKING};
        case 'PreToolUse':
        case 'PostToolUse':
        case 'PostToolUseFailure':
            return {...base, status: 'working', tool: event.tool, step: stepFor(tool, event.input)};
        case 'PermissionRequest':
            return {...base, status: 'waiting', tool: event.tool, step: stepFor(tool, event.input)};
        case 'Notification':
            if (event.notificationType === 'permission_prompt') return {...base, ...kept, status: 'waiting'};
            if (event.notificationType === 'idle_prompt')
                return previous?.status === 'done' ? previous : {...base, ...rested, status: 'idle'};
            return previous ?? {...base, ...kept};
        case 'PreCompact':
            return {...base, status: 'working', tool: null, step: STEP_COMPACTING};
        case 'Stop':
            return {...base, ...rested, status: 'done'};
        default:
            return previous ?? {...base, ...kept};
    }
}

export function displayStatus(state: SessionState, nowMs: number): SessionStatus {
    return state.status === 'done' && nowMs - state.updatedAt > IDLE_AFTER_MS ? 'idle' : state.status;
}

export function finishedSessions(previous: readonly SessionState[], next: readonly SessionState[]): SessionState[] {
    const before = new Map(previous.map(state => [state.sessionId, state.status]));
    return next.filter(state => state.status === 'done' && before.get(state.sessionId) === 'working');
}

export function doneMessage(state: SessionState): string {
    return t.ai.finishedIn(PROVIDER_NAMES[state.provider], state.repo);
}

export function countByStatus(states: readonly SessionState[], nowMs: number): Record<SessionStatus | 'all', number> {
    const counts = {all: states.length, working: 0, waiting: 0, done: 0, idle: 0};
    for (const state of states) counts[displayStatus(state, nowMs)]++;
    return counts;
}

export function sessionMeta(state: SessionState, stats: SessionStats | null, status: SessionStatus, nowMs: number): string {
    const parts: string[] = [];
    if (stats?.model) parts.push(modelDisplayName(stats.model));
    if (stats?.branch) parts.push(stats.branch);
    if (status === 'idle') parts.push(t.ai.idleFor(formatSpan((nowMs - (stats?.lastAt ?? state.updatedAt)) / 1000)));
    else if (stats) parts.push(formatSpan((nowMs - stats.startedAt) / 1000));
    return parts.join(' · ');
}

export function sessionStep(step: string, status: SessionStatus, pending: boolean): string {
    if (pending) return '';
    return status === 'waiting' ? [t.ai.answerInTerminal, stepLabel(step)].filter(Boolean).join(' · ') : stepLabel(step);
}

export function sessionsHint(provider: AiProvider | null, hooked: boolean): string {
    if (!hooked) return t.ai.installHookToSee;
    return provider === null ? t.ai.openAnyAssistant : t.ai.openAssistant(PROVIDER_NAMES[provider]);
}

export function contextUsage(contextTokens: number): ContextUsage | null {
    if (contextTokens <= 0) return null;
    const window = contextWindow(contextTokens);
    const fraction = Math.min(1, contextTokens / window);
    return {fraction, warn: fraction >= CONTEXT_WARN_FRACTION, text: t.ai.contextTokens(formatTokens(contextTokens), formatTokens(window))};
}

export function parentPid(stat: string): number | null {
    const end = stat.lastIndexOf(')');
    if (end < 0) return null;
    const ppid =
        stat
            .slice(end + 1)
            .trim()
            .split(/\s+/)[1] ?? '';
    return /^\d+$/.test(ppid) ? Number(ppid) : null;
}

export function parseShortstat(text: string): DiffStat | null {
    const files = /(\d+) files? changed/.exec(text);
    if (!files) return null;
    const count = (pattern: RegExp): number => Number(pattern.exec(text)?.[1] ?? 0);
    return {files: Number(files[1]), added: count(/(\d+) insertions?\(\+\)/), removed: count(/(\d+) deletions?\(-\)/)};
}

export function diffFiles({files}: DiffStat): string {
    return `· ${t.github.files(files)}`;
}

function toolInputOf(input: unknown): Record<string, unknown> {
    return isRecord(input) && isRecord(input.tool_input) ? input.tool_input : {};
}

function commandOf({command}: Record<string, unknown>): string | null {
    return nonEmpty(Array.isArray(command) ? command.filter(part => typeof part === 'string').join(' ') : command);
}

export function requestSummary(input: unknown, tool: string): string {
    if (tool.startsWith('mcp__')) return ellipsize(toolLabel(tool), SUMMARY_CHARS);
    const toolInput = toolInputOf(input);
    const path = nonEmpty(toolInput.file_path) ?? nonEmpty(toolInput.path);
    const raw =
        commandOf(toolInput)?.replace(/\s+/g, ' ').trim() ?? (path === null ? null : basename(path)) ?? nonEmpty(toolInput.url) ?? tool;
    return ellipsize(raw, SUMMARY_CHARS);
}

export function requestDetail(input: unknown, tool = ''): string | null {
    const toolInput = toolInputOf(input);
    const known = tool.startsWith('mcp__') ? [] : [commandOf(toolInput), ...DETAIL_KEYS.map(key => toolInput[key])];
    const whole = Object.keys(toolInput).length > 0 ? JSON.stringify(toolInput) : null;
    return known.map(nonEmpty).find(value => value !== null) ?? whole;
}

export function parsePending(fileName: string, text: string): PendingRequest | null {
    const name = PENDING_FILE.exec(fileName);
    if (!name) return null;
    const data = parseJson(text);
    if (!isRecord(data)) return null;
    const {pid, tool, since} = data;
    if (typeof pid !== 'number' || !Number.isSafeInteger(pid) || pid <= 0) return null;
    if (typeof tool !== 'string' || tool === '' || typeof since !== 'number' || !Number.isFinite(since)) return null;
    const [, sessionId = '', request = ''] = name;
    const detail = requestDetail(data.input, tool);
    return {
        key: `${sessionId}.${request}`,
        sessionId,
        request,
        pid,
        tool,
        summary: requestSummary(data.input, tool),
        ...(detail === null ? {} : {detail}),
        since,
    };
}

export function decisionJson(decision: Decision): string {
    return `${JSON.stringify({behavior: decision})}\n`;
}

export function oldestPending(list: readonly PendingRequest[], sessionId?: string): PendingRequest | null {
    let oldest: PendingRequest | null = null;
    for (const pending of list)
        if ((sessionId === undefined || pending.sessionId === sessionId) && (oldest === null || pending.since < oldest.since))
            oldest = pending;
    return oldest;
}
