import Clutter from 'gi://Clutter';
import St from 'gi://St';

import {frodoIcon} from './icons.js';
import {textButton} from './buttons.js';
import {column, label, row} from './layout.js';
import {t} from '../i18n/i18n.js';

export function card(styleClass = ''): St.BoxLayout {
    return column(`frodo-card ${styleClass}`.trim());
}

export function cardTitle(text: string): St.Label {
    return label(text, 'frodo-card-title');
}

export function cardHeading(text: string): St.Label {
    return label(text, 'frodo-card-heading');
}

export function emptyState(text: string): St.Label {
    return new St.Label({text, style_class: 'frodo-empty-state', x_expand: true, x_align: Clutter.ActorAlign.CENTER});
}

export function gate(icon: St.Icon, title: St.Label, body: St.Label, buttons: readonly St.Button[]): St.BoxLayout {
    const box = column('frodo-gate');
    const tile = new St.Bin({style_class: 'frodo-tile-neutral frodo-gate-tile', child: icon});
    const actions = row('frodo-gate-buttons');
    for (const button of buttons) actions.add_child(button);
    for (const child of [tile, title, body, actions]) {
        child.x_align = Clutter.ActorAlign.CENTER;
        box.add_child(child);
    }
    return box;
}

export function backHeader(title: string, onBack: () => void): St.BoxLayout {
    const header = row('frodo-back-header');
    const back = textButton(t.common.back, onBack, 'control', frodoIcon('arrow-left'));
    back.add_style_class_name('frodo-back-button');
    header.add_child(back);
    const heading = label(title, 'frodo-back-title');
    heading.x_expand = true;
    header.add_child(heading);
    return header;
}
