export interface LibrespotChild {
    terminate(): void;
    kill(): void;
}

export interface LibrespotChildHandlers {
    onStderr(line: string): void;
    onExit(): void;
}

export interface LibrespotHost {
    readonly configDir: string;
    machine(): Promise<string>;
    binary(): string | null;
    ownBinary(): boolean;
    installedVersion(): string | null;
    hasCredentials(): boolean;
    download(url: string, onProgress: (fraction: number) => void): Promise<Uint8Array | null>;
    sha256(bytes: Uint8Array): string;
    extract(bytes: Uint8Array, version: string): Promise<boolean>;
    remove(): Promise<void>;
    authenticate(argv: string[], onLine: (line: string) => void): Promise<boolean>;
    cancelAuthenticate(): void;
    spawn(argv: string[], handlers: LibrespotChildHandlers): LibrespotChild | null;
    isPlaying(): Promise<boolean>;
    openUri(uri: string): void;
    destroy(): void;
}
