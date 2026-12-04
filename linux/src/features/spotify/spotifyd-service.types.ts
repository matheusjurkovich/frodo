import type {FrodoSettings} from '../../settings/frodo-settings.js';
import type {SpotifydHost} from './spotifyd-client.types.js';

export type SpotifydStatus =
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

export interface SpotifydServiceEvents {
    changed: [];
}

export interface SpotifydServiceDependencies {
    readonly settings: FrodoSettings;
    readonly host: SpotifydHost;
    readonly now?: () => number;
}
