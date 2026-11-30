export interface AppButtonActions {
    readonly activate: () => void;
    readonly close: () => Promise<unknown>;
}
