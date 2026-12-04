import type {FrodoSettings} from '../../settings/frodo-settings.js';
import type {SoloistHost} from './soloist-client.types.js';

export type SoloistStatus =
    | 'missing'
    | 'installing'
    | 'unsupported'
    | 'no-key'
    | 'unpaired'
    | 'ready'
    | 'starting'
    | 'pairing'
    | 'running'
    | 'crashed'
    | 'failed'
    | 'expired';

export interface SoloistServiceEvents {
    changed: [];
}

export interface SoloistServiceDependencies {
    readonly settings: FrodoSettings;
    readonly host: SoloistHost;
    readonly now?: () => number;
}
