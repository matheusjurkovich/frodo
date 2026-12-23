import Clutter from 'gi://Clutter';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import type {Disposables} from '../disposables.js';
import type {IslandHandle} from '../island-handle.types.js';

export function islandMenu(
    island: IslandHandle,
    source: St.Button,
    alignment: number,
    disposables: Disposables,
    styleClasses: readonly string[],
): PopupMenu.PopupMenu {
    disposables.signal(
        source,
        source.connect('key-press-event', (_source, event) => {
            if (![Clutter.KEY_space, Clutter.KEY_Return, Clutter.KEY_Down].includes(event.get_key_symbol())) return Clutter.EVENT_PROPAGATE;
            source.emit('clicked', 1);
            return Clutter.EVENT_STOP;
        }),
    );
    const menu = new PopupMenu.PopupMenu(source, alignment, St.Side.TOP);
    menu.setSourceAlignment(alignment);
    for (const styleClass of styleClasses) menu.box.add_style_class_name(styleClass);
    new PopupMenu.PopupMenuManager(source).addMenu(menu);
    Main.layoutManager.uiGroup.add_child(menu.actor);
    menu.actor.hide();
    disposables.add(() => {
        menu.destroy();
    });
    disposables.add(island.holdWhileOpen(menu));
    disposables.add(
        island.on('closed', () => {
            menu.close();
        }),
    );
    return menu;
}
