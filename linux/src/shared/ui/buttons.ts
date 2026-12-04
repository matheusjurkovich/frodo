import Clutter from 'gi://Clutter';
import type Gio from 'gi://Gio';
import St from 'gi://St';
import {ICON_SIZES} from './buttons.const.js';
import {frodoIcon} from './icons.js';
import {spin} from './motion.js';
import type {ButtonVariant, IconButtonSize, ChipVariant} from './buttons.types.js';

export function contentButton(
    styleClass: string,
    child: Clutter.Actor,
    onClick: (() => void) | null,
    props: Partial<St.Button.ConstructorProps> = {},
): St.Button {
    const button = new St.Button({style_class: styleClass, child, can_focus: true, ...props});
    if (onClick) button.connect('clicked', onClick);
    return button;
}

export function iconButton(
    icon: Gio.Icon,
    accessibleName: string,
    onClick: () => void,
    variant: ButtonVariant = 'control',
    size: IconButtonSize = 36,
): St.Button {
    const glyph = new St.Icon({
        gicon: icon,
        icon_size: ICON_SIZES[size],
        x_align: Clutter.ActorAlign.CENTER,
        y_align: Clutter.ActorAlign.CENTER,
    });
    return contentButton(`frodo-button frodo-button-${variant} frodo-icon-button-${size}`, glyph, onClick, {
        y_align: Clutter.ActorAlign.CENTER,
        accessible_name: accessibleName,
    });
}

export function textButton(text: string, onClick: () => void, variant: ButtonVariant = 'control', icon?: Gio.Icon): St.Button {
    const content = new St.BoxLayout({
        style_class: 'frodo-button-content',
        x_align: Clutter.ActorAlign.CENTER,
        y_align: Clutter.ActorAlign.CENTER,
    });
    if (icon) content.add_child(new St.Icon({gicon: icon, style_class: 'frodo-button-icon', y_align: Clutter.ActorAlign.CENTER}));
    content.add_child(new St.Label({text, y_align: Clutter.ActorAlign.CENTER}));
    return contentButton(`frodo-button frodo-button-${variant} frodo-text-button`, content, onClick, {
        y_align: Clutter.ActorAlign.CENTER,
        accessible_name: text,
    });
}

export function chip(text: string, variant: ChipVariant = 'neutral'): St.Label {
    return new St.Label({text, style_class: `frodo-chip frodo-chip-${variant}`, y_align: Clutter.ActorAlign.CENTER});
}

function spinnerOf(button: St.Button): {icon: St.Icon; temporary: boolean} | null {
    const child = button.child;
    if (child instanceof St.Icon) return {icon: child, temporary: false};
    if (!(child instanceof St.BoxLayout)) return null;
    const first = child.get_first_child();
    if (first instanceof St.Icon) return {icon: first, temporary: false};
    const icon = new St.Icon({gicon: frodoIcon('refresh'), style_class: 'frodo-button-icon', y_align: Clutter.ActorAlign.CENTER});
    child.insert_child_at_index(icon, 0);
    return {icon, temporary: true};
}

export function runBusy(button: St.Button, task: () => Promise<unknown>): void {
    if (button.has_style_class_name('frodo-button-busy')) return;
    let alive = true;
    const destroyId = button.connect('destroy', () => {
        alive = false;
    });
    button.add_style_class_name('frodo-button-busy');
    button.reactive = false;
    const spinner = spinnerOf(button);
    const stop = spinner ? spin(spinner.icon) : null;
    const done = (): void => {
        if (!alive) return;
        button.disconnect(destroyId);
        if (spinner?.temporary) spinner.icon.destroy();
        else stop?.();
        button.remove_style_class_name('frodo-button-busy');
        button.reactive = true;
    };
    task().then(done, done);
}

export function setButtonText(button: St.Button, text: string): void {
    const content = button.get_child();
    const labels = content ? content.get_children().filter((child): child is St.Label => child instanceof St.Label) : [];
    for (const item of labels) item.text = text;
    button.accessible_name = text;
}
