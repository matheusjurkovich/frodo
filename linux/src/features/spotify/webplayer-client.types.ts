export interface WebPlayerChild {
    terminate(): void;
    kill(): void;
}

export interface WebPlayerServeHandlers {
    token(): string | null;
    onEvent(query: string | null): void;
}

export interface WebPlayerHost {
    readonly profileDir: string;
    browser(): string | null;
    serve(page: string, handlers: WebPlayerServeHandlers): string | null;
    stopServing(): void;
    spawn(argv: string[], onExit: () => void): WebPlayerChild | null;
    destroy(): void;
}
