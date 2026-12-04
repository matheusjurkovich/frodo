export interface SoloistChild {
    terminate(): void;
    kill(): void;
}

export interface SoloistChildHandlers {
    onLine(line: string): void;
    onExit(code: number): void;
}

export interface SoloistSocket {
    send(text: string): boolean;
    close(): void;
}

export interface SoloistHost {
    readonly dataDir: string;
    readonly cacheDir: string;
    machine(): Promise<string>;
    binary(): string | null;
    ownBinary(): boolean;
    installedVersion(): string | null;
    hasApiKey(): boolean;
    hasSession(): boolean;
    download(url: string, onProgress: (fraction: number) => void): Promise<Uint8Array | null>;
    install(bytes: Uint8Array): Promise<string | null>;
    saveApiKey(argv: string[], key: string): Promise<boolean>;
    remove(): Promise<void>;
    spawn(argv: string[], handlers: SoloistChildHandlers): SoloistChild | null;
    openSocket(onClose: () => void): Promise<SoloistSocket | null>;
    destroy(): void;
}
