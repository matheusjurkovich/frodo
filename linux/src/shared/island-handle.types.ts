import type Clutter from 'gi://Clutter';
import type St from 'gi://St';
import type * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import type {Disposer} from './disposables.types.js';
import type {Emitter} from './emitter.js';

export interface IslandHandleEvents {
    opening: [];
    closed: [];
}

export interface IslandHandle extends Pick<Emitter<IslandHandleEvents>, 'on'> {
    readonly overlay: St.Widget;
    readonly hoverOpenedAt: number | null;
    close(animate?: boolean): void;
    grabKeyboard(focus: Clutter.Actor, onEscape?: () => boolean): void;
    holdWhileOpen(menu: PopupMenu.PopupMenu): Disposer;
}
