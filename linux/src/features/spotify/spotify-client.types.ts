export interface SpotifyHttpResponse {
    readonly status: number;
    readonly body: string;
    readonly retryAfter: string | null;
}

export type HttpMethod = 'GET' | 'PUT' | 'POST';

export interface SpotifyBackend {
    request(method: HttpMethod, url: string, token: string, body: string | null): Promise<SpotifyHttpResponse>;
    postForm(url: string, body: string): Promise<SpotifyHttpResponse>;
    lookupRefresh(): Promise<string | null>;
    storeRefresh(token: string): Promise<void>;
    clearRefresh(): Promise<void>;
    randomBytes(length: number): Uint8Array;
    sha256Hex(value: string): string;
    listen(onQuery: (query: string | null) => void): boolean;
    stopListening(): void;
    openUri(uri: string): void;
    destroy(): void;
}
