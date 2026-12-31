import {REFRESH_SKEW_MS} from './claude-credentials.const.js';
import {isObject, parseJson, text} from '../../shared/json.js';
import type {Credentials} from './claude-credentials.types.js';

export function parseCredentials(json: string | null): Credentials | null {
    const root = parseJson(json);
    const data = isObject(root) ? root.claudeAiOauth : null;
    if (!isObject(data)) return null;
    const accessToken = text(data.accessToken);
    if (!accessToken) return null;
    return {
        accessToken,
        refreshToken: text(data.refreshToken),
        expiresAt: Number(data.expiresAt) || 0,
        subscriptionType: text(data.subscriptionType),
        rateLimitTier: text(data.rateLimitTier),
    };
}

export function needsRefresh(expiresAt: number, now: number): boolean {
    return expiresAt > 0 && expiresAt - now <= REFRESH_SKEW_MS;
}
