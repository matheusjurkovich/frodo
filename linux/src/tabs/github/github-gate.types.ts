export interface GitHubGate {
    readonly title: string;
    readonly body: string;
    readonly primary: 'login' | 'settings' | null;
}
