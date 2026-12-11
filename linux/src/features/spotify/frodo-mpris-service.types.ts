import type Gio from 'gi://Gio';
import type {Emitter} from '../../shared/emitter.js';
import type {PlayerState} from './spotify.types.js';

export interface FrodoMprisDependencies {
    readonly spotify: Pick<Emitter<{changed: []}>, 'on'> & {
        readonly player: PlayerState | null;
        watch(): () => void;
        pause(): Promise<boolean | null>;
        resume(): Promise<boolean | null>;
        next(): Promise<boolean | null>;
        previous(): Promise<boolean | null>;
    };
    readonly soloist: Pick<Emitter<{changed: []}>, 'on'> & {readonly running: boolean};
    readonly bus?: Gio.DBusConnection;
    readonly now?: () => number;
}
