import type {LibrespotHost} from './librespot-client.types.js';

export type LibrespotStatus =
    'missing' | 'installing' | 'unsupported' | 'signed-out' | 'authenticating' | 'ready' | 'running' | 'crashed' | 'failed';

export interface LibrespotServiceEvents {
    changed: [];
}

export interface LibrespotServiceDependencies {
    readonly host: LibrespotHost;
    readonly now?: () => number;
}
