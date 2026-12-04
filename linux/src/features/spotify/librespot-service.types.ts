import type {FrodoSettings} from '../../settings/frodo-settings.js';
import type {LibrespotHost} from './librespot-client.types.js';

export type LibrespotStatus =
    | 'missing'
    | 'installing'
    | 'unsupported'
    | 'signed-out'
    | 'authenticating'
    | 'ready'
    | 'starting'
    | 'running'
    | 'crashed'
    | 'failed'
    | 'refused';

export interface LibrespotServiceEvents {
    changed: [];
}

export interface LibrespotServiceDependencies {
    readonly settings: FrodoSettings;
    readonly host: LibrespotHost;
    readonly now?: () => number;
}
