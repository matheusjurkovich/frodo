import type {FrodoSettings} from '../../settings/frodo-settings.js';
import type {WebPlayerHost} from './webplayer-client.types.js';

export type WebPlayerStatus = 'missing' | 'ready' | 'starting' | 'running' | 'failed';

export interface WebPlayerServiceEvents {
    changed: [];
}

export interface WebPlayerServiceDependencies {
    readonly settings: FrodoSettings;
    readonly host: WebPlayerHost;
    readonly token: () => Promise<string | null>;
    readonly missingScopes?: (required: readonly string[]) => string[];
    readonly now?: () => number;
}
