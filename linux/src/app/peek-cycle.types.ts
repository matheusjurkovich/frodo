export interface PeekCycleDependencies {
    active(): boolean;
    everyMinutes(): number;
    seconds(): number;
    canStart(): boolean;
    start(seconds: number): void;
    end(): void;
}
