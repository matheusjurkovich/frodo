import {capitalize} from '../../shared/format.js';
import {count, isRecord} from '../../shared/json.js';
import {addCell, hourStart} from '../../shared/consumption.js';
import type {ModelGroups, UsageCell} from '../../shared/consumption.types.js';
import {clockTime, meterLevel} from '../../shared/meter.js';
import type {Meter} from '../../shared/meter.types.js';
import {PACIFIC, HASH, MINUTE_MS, DROPPED_WORDS, FAMILIES, GEMINI_PER_MINUTE_LIMIT} from './gemini-usage.const.js';
import type {GeminiRequest, GeminiSession, GeminiQuota} from './gemini-usage.types.js';

const pacificParts = new Intl.DateTimeFormat('en-US', {
    timeZone: PACIFIC,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
});

function request(value: unknown): GeminiRequest | null {
    if (!isRecord(value) || value.type !== 'gemini' || !isRecord(value.tokens) || typeof value.id !== 'string') return null;
    const at = typeof value.timestamp === 'string' ? Date.parse(value.timestamp) : NaN;
    if (Number.isNaN(at)) return null;
    const {tokens} = value;
    const cached = count(tokens.cached);
    return {
        id: value.id,
        at,
        model: typeof value.model === 'string' ? value.model : '',
        input: Math.max(0, count(tokens.input) - cached) + count(tokens.tool),
        output: count(tokens.output) + count(tokens.thoughts),
        cacheRead: cached,
    };
}

function records(content: string): unknown[] {
    try {
        const whole: unknown = JSON.parse(content);
        return isRecord(whole) && Array.isArray(whole.messages) ? [whole, ...(whole.messages as unknown[])] : [whole];
    } catch {
        return content.split('\n').flatMap(line => {
            try {
                return [JSON.parse(line) as unknown];
            } catch {
                return [];
            }
        });
    }
}

export class GeminiSessionParser {
    readonly #requests = new Map<string, GeminiRequest>();
    #id: string | null = null;

    feed(content: string): void {
        for (const raw of content.split('\n')) this.line(raw);
    }

    line(raw: string): boolean {
        try {
            this.ingest(JSON.parse(raw));
            return true;
        } catch {
            return false;
        }
    }

    ingest(record: unknown): void {
        if (!isRecord(record)) return;
        const add = (value: unknown): void => {
            const found = request(value);
            if (found) this.#requests.set(found.id, found);
        };
        if (this.#id === null && typeof record.sessionId === 'string') this.#id = record.sessionId;
        if (isRecord(record.$set) && Array.isArray(record.$set.messages)) (record.$set.messages as unknown[]).forEach(add);
        add(record);
    }

    result(): GeminiSession | null {
        return this.#id === null ? null : {id: this.#id, requests: [...this.#requests.values()]};
    }
}

export function parseGeminiSession(content: string): GeminiSession | null {
    const parser = new GeminiSessionParser();
    for (const record of records(content)) parser.ingest(record);
    return parser.result();
}

export function geminiCells(requests: Iterable<GeminiRequest>, project: string, session: string): UsageCell[] {
    const cells = new Map<string, UsageCell>();
    for (const {at, model, input, output, cacheRead} of requests)
        addCell(cells, {hour: hourStart(at), model, project, session, input, output, cacheRead});
    return [...cells.values()];
}

export function parseProjects(content: string | null): [string, string][] {
    try {
        const data: unknown = JSON.parse(content ?? '');
        if (!isRecord(data) || !isRecord(data.projects)) return [];
        return Object.entries(data.projects).filter((entry): entry is [string, string] => typeof entry[1] === 'string');
    } catch {
        return [];
    }
}

export function projectName(dir: string, namesByHash: ReadonlyMap<string, string>): string {
    return HASH.test(dir) ? (namesByHash.get(dir) ?? 'outro') : dir;
}

function pacificWall(ms: number): number[] {
    const parts = new Map(pacificParts.formatToParts(new Date(ms)).map(part => [part.type, Number(part.value)]));
    return (['year', 'month', 'day', 'hour', 'minute', 'second'] as const).map(type => parts.get(type) ?? 0);
}

function pacificOffset(ms: number): number {
    const [year = 0, month = 1, day = 1, hour = 0, minute = 0, second = 0] = pacificWall(ms);
    return Date.UTC(year, month - 1, day, hour, minute, second) - Math.floor(ms / 1000) * 1000;
}

function pacificMidnight(year: number, month: number, day: number): number {
    const wall = Date.UTC(year, month - 1, day);
    const guess = wall - pacificOffset(wall);
    return wall - pacificOffset(guess);
}

function pacificDate(ms: number): [number, number, number] {
    const [year = 0, month = 1, day = 1] = pacificWall(ms);
    return [year, month, day];
}

export function pacificDayStart(nowMs: number): number {
    return pacificMidnight(...pacificDate(nowMs));
}

export function nextPacificReset(nowMs: number): number {
    const [year, month, day] = pacificDate(nowMs);
    return pacificMidnight(year, month, day + 1);
}

export function geminiQuota(times: Iterable<number>, limit: number, nowMs: number): GeminiQuota {
    const start = pacificDayStart(nowMs);
    let requests = 0;
    let perMinute = 0;
    for (const at of times) {
        if (at < start || at > nowMs) continue;
        requests++;
        if (at > nowMs - MINUTE_MS) perMinute++;
    }
    return {requests, limit, perMinute, resetsAt: nextPacificReset(nowMs)};
}

function geminiFamily(model: string): string {
    const name = model.toLowerCase();
    if (name.includes('flash')) return 'gemini-flash';
    if (name.includes('pro')) return 'gemini-pro';
    return 'gemini-other';
}

function geminiLabel(model: string): string {
    if (!model.toLowerCase().startsWith('gemini-')) return model || 'Outro';
    const [version = '', ...rest] = model.slice(7).split('-');
    const words = rest.filter(word => !DROPPED_WORDS.has(word) && !/^\d+$/.test(word)).map(capitalize);
    return ['Gemini', version, ...words].join(' ');
}

export const geminiModels: ModelGroups = {order: FAMILIES, family: geminiFamily, label: geminiLabel};

export function geminiMeters(quota: GeminiQuota | null): Meter[] {
    if (!quota) return [];
    const count = (n: number): string => n.toLocaleString('pt-BR');
    const daily = quota.limit > 0 ? (quota.requests / quota.limit) * 100 : 0;
    const minute = (quota.perMinute / GEMINI_PER_MINUTE_LIMIT) * 100;
    return [
        {
            key: 'daily',
            label: 'Pedidos hoje (estimado)',
            short: 'Pedidos hoje',
            percent: daily,
            level: meterLevel(daily),
            note: `${count(quota.requests)} de ${count(quota.limit)} · reinicia às ${clockTime(quota.resetsAt)}`,
        },
        {
            key: 'minute',
            label: 'Pedidos por minuto (estimado)',
            short: 'Por minuto',
            percent: minute,
            level: meterLevel(minute),
            note: `${quota.perMinute} de ${GEMINI_PER_MINUTE_LIMIT} no último minuto`,
        },
    ];
}
