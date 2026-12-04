import {isRecord, text} from '../../shared/json.js';
import {AUTHORIZE_URL, BASE64URL, CLIENT_ID_PATTERN, REDIRECT_URI, REFRESH_MARGIN_MS, SCOPES} from './spotify-auth.const.js';
import type {AuthorizeParams, CallbackResult, TokenSet} from './spotify-auth.types.js';

export function base64url(bytes: Uint8Array): string {
    let out = '';
    for (let i = 0; i < bytes.length; i += 3) {
        const a = bytes[i] ?? 0;
        const b = bytes[i + 1] ?? 0;
        const c = bytes[i + 2] ?? 0;
        const n = (a << 16) | (b << 8) | c;
        const chars = [n >> 18, (n >> 12) & 63, (n >> 6) & 63, n & 63].map(index => BASE64URL[index] ?? '');
        out += chars.slice(0, Math.min(4, bytes.length - i + 1)).join('');
    }
    return out;
}

export function hexToBytes(hex: string): Uint8Array {
    const clean = hex.trim();
    const bytes = new Uint8Array(Math.floor(clean.length / 2));
    for (let i = 0; i < bytes.length; i++) bytes[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    return bytes;
}

export function challengeFromSha256Hex(hex: string): string {
    return base64url(hexToBytes(hex));
}

export function isValidClientId(value: string): boolean {
    return CLIENT_ID_PATTERN.test(value.trim());
}

const encode = (params: Record<string, string>): string =>
    Object.entries(params)
        .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
        .join('&');

export function authorizeUrl({clientId, challenge, state}: AuthorizeParams): string {
    return `${AUTHORIZE_URL}?${encode({
        response_type: 'code',
        client_id: clientId,
        scope: SCOPES.join(' '),
        redirect_uri: REDIRECT_URI,
        code_challenge_method: 'S256',
        code_challenge: challenge,
        state,
    })}`;
}

export function parseQuery(query: string | null): Record<string, string> {
    const out: Record<string, string> = {};
    for (const pair of (query ?? '').split('&')) {
        if (pair === '') continue;
        const [key = '', value = ''] = pair.split('=');
        const decode = (part: string): string => {
            try {
                return decodeURIComponent(part.replace(/\+/g, ' '));
            } catch {
                return '';
            }
        };
        out[decode(key)] = decode(value);
    }
    return out;
}

export function parseCallback(params: Record<string, string>, expectedState: string): CallbackResult {
    if (expectedState === '' || params.state !== expectedState) return {kind: 'invalid'};
    if (params.error) return {kind: 'denied'};
    const code = params.code;
    return code ? {kind: 'code', code} : {kind: 'invalid'};
}

export function codeExchangeBody(clientId: string, code: string, verifier: string): string {
    return encode({grant_type: 'authorization_code', code, redirect_uri: REDIRECT_URI, client_id: clientId, code_verifier: verifier});
}

export function refreshBody(clientId: string, refreshToken: string): string {
    return encode({grant_type: 'refresh_token', refresh_token: refreshToken, client_id: clientId});
}

export function parseTokenResponse(json: unknown, now: number): TokenSet | null {
    if (!isRecord(json)) return null;
    const accessToken = text(json.access_token);
    const expires = json.expires_in;
    if (accessToken === null || typeof expires !== 'number') return null;
    const scope = text(json.scope);
    return {
        accessToken,
        refreshToken: text(json.refresh_token),
        expiresAt: now + expires * 1000,
        scopes: scope === null ? null : scope.split(' ').filter(item => item !== ''),
    };
}

export function isInvalidGrant(json: unknown): boolean {
    return isRecord(json) && json.error === 'invalid_grant';
}

export function needsRefresh(expiresAt: number, now: number): boolean {
    return expiresAt - now < REFRESH_MARGIN_MS;
}

export function missingScopes(granted: readonly string[] | null, required: readonly string[]): string[] {
    if (granted === null) return [];
    return required.filter(scope => !granted.includes(scope));
}
