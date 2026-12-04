import Clutter from 'gi://Clutter';
import St from 'gi://St';
import {frodoIcon} from '../../shared/ui/icons.js';

export function cover(styleClass: string): St.Bin {
    return new St.Bin({
        style_class: `frodo-spotify-cover frodo-spotify-cover-empty ${styleClass}`,
        child: new St.Icon({gicon: frodoIcon('music')}),
        y_align: Clutter.ActorAlign.CENTER,
    });
}

export function setCover(bin: St.Bin, url: string | null): void {
    const empty = url === null || url === '';
    bin.style = empty ? null : `background-image: url(${JSON.stringify(url)});`;
    bin.child.visible = empty;
    if (empty) bin.add_style_class_name('frodo-spotify-cover-empty');
    else bin.remove_style_class_name('frodo-spotify-cover-empty');
}
