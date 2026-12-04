export interface SpotifyHttpResponse {
    readonly status: number;
    readonly body: string;
}

export type HttpMethod = 'GET' | 'POST';

export interface SpotifyBackend {
    request(method: HttpMethod, path: string, body?: string): Promise<SpotifyHttpResponse>;
    destroy(): void;
}
