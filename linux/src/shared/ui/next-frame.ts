import type Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';

export function beforeNextFrame(owner: Clutter.Actor, run: () => void): () => void {
    const laters = global.compositor.get_laters();
    let later = 0;
    owner.connect('destroy', () => {
        if (later !== 0) laters.remove(later);
        later = 0;
    });
    return () => {
        if (later !== 0) return;
        later = laters.add(Meta.LaterType.BEFORE_REDRAW, () => {
            later = 0;
            run();
            return GLib.SOURCE_REMOVE;
        });
    };
}
