import Clutter from 'gi://Clutter';
import type Gio from 'gi://Gio';
import St from 'gi://St';
import {setSourceColor} from '../shared/ui/cairo.js';
import type {Component} from '../shared/ui/lifecycle.types.js';
import {isSymbolicIcon} from '../shared/ui/symbolic-icon.js';

export class Avatar implements Component {
    readonly actor = new St.Widget({
        style_class: 'frodo-pill-avatar',
        layout_manager: new Clutter.BinLayout(),
        y_align: Clutter.ActorAlign.CENTER,
    });

    readonly #corners = new St.DrawingArea({style_class: 'frodo-pill-avatar-corners', x_expand: true, y_expand: true});

    constructor(gicon: Gio.Icon) {
        if (isSymbolicIcon(gicon)) this.actor.add_style_class_name('frodo-pill-avatar-symbolic');
        this.#corners.connect('repaint', () => {
            this.#paint();
        });
        this.actor.add_child(new St.Icon({gicon, style_class: 'frodo-pill-avatar-icon'}));
        this.actor.add_child(this.#corners);
    }

    #paint(): void {
        const context = this.#corners.get_context();
        const node = this.#corners.get_theme_node();
        const [width, height] = this.#corners.get_surface_size();
        const radius = Math.min(node.get_border_radius(St.Corner.TOPLEFT), width / 2, height / 2);
        context.rectangle(0, 0, width, height);
        context.moveTo(radius, 0);
        context.arcNegative(radius, radius, radius, -Math.PI / 2, Math.PI);
        context.lineTo(0, height - radius);
        context.arcNegative(radius, height - radius, radius, Math.PI, Math.PI / 2);
        context.lineTo(width - radius, height);
        context.arcNegative(width - radius, height - radius, radius, Math.PI / 2, 0);
        context.lineTo(width, radius);
        context.arcNegative(width - radius, radius, radius, 0, -Math.PI / 2);
        context.closePath();
        setSourceColor(context, node.get_foreground_color());
        context.fill();
        context.$dispose();
    }

    destroy(): void {
        this.actor.destroy();
    }
}
