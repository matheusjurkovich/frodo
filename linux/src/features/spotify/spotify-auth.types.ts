export type CallbackResult = {readonly kind: 'code'; readonly code: string} | {readonly kind: 'denied'} | {readonly kind: 'invalid'};

export interface AuthorizeParams {
    readonly clientId: string;
    readonly challenge: string;
    readonly state: string;
}

export interface TokenSet {
    readonly accessToken: string;
    readonly refreshToken: string | null;
    readonly expiresAt: number;
    readonly scopes: readonly string[] | null;
}
