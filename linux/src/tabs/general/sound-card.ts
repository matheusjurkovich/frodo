import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import Pango from 'gi://Pango';
import type St from 'gi://St';
import {QuickSlider} from 'resource:///org/gnome/shell/ui/quickSettings.js';

import {volumeLabel} from '../../features/system/mixer.js';
import type {Mixer} from '../../features/system/mixer-service.js';
import {Disposables} from '../../shared/disposables.js';
import {card} from '../../shared/ui/card.js';
import {column, label, row} from '../../shared/ui/layout.js';
import {whileMapped} from '../../shared/ui/lifecycle.js';
import type {Component} from '../../shared/ui/lifecycle.types.js';
import type {NativeControls} from './native-controls.js';
import type {SliderSlots} from './native-controls.types.js';
import {t} from '../../shared/i18n/i18n.js';

function group(slots: SliderSlots, title: string, device: St.Label, value: St.Label): St.BoxLayout {
    const header = row('frodo-sound-header');
    device.x_expand = true;
    for (const child of [label(title, 'frodo-sound-title'), device, value]) header.add_child(child);
    const body = column('frodo-sound-body');
    body.y_align = Clutter.ActorAlign.CENTER;
    body.add_child(header);
    body.add_child(slots.slider);
    const line = row('frodo-sound-group');
    for (const child of [slots.icon, body, slots.menu]) line.add_child(child);
    slots.slider.bind_property('visible', line, 'visible', GObject.BindingFlags.SYNC_CREATE);
    return line;
}

function deviceLabel(): St.Label {
    const device = label('', 'frodo-sound-device');
    device.clutter_text.ellipsize = Pango.EllipsizeMode.END;
    return device;
}

function setMuted(icon: St.Bin, muted: boolean): void {
    if (muted) icon.add_style_class_name('frodo-sound-muted');
    else icon.remove_style_class_name('frodo-sound-muted');
}

export class SoundCard implements Component {
    readonly actor = card('frodo-sound');
    readonly #mixer: Mixer;
    readonly #volume = label('', 'frodo-sound-value');
    readonly #microphone = label('', 'frodo-sound-value');
    readonly #brightness = label('', 'frodo-sound-value');
    readonly #sink = deviceLabel();
    readonly #source = deviceLabel();
    readonly #disposables = new Disposables();
    readonly #values = new Disposables();

    constructor(controls: NativeControls, mixer: Mixer) {
        this.#mixer = mixer;
        this.actor.add_child(group(controls.output, t.common.volume, this.#sink, this.#volume));
        this.actor.add_child(group(controls.input, t.common.microphone, this.#source, this.#microphone));
        this.actor.add_child(group(controls.brightness, t.general.brightness, label('', 'frodo-sound-device'), this.#brightness));

        this.#disposables.add(
            this.#mixer.on('changed', () => {
                this.#syncDevices(controls);
            }),
        );
        this.#syncDevices(controls);
        this.#disposables.add(
            whileMapped(
                this.actor,
                () => {
                    this.#follow(controls.output.slider, this.#volume, () => this.#mixer.output?.muted ?? false);
                    this.#follow(controls.input.slider, this.#microphone, () => this.#mixer.input?.muted ?? false);
                    this.#follow(controls.brightness.slider, this.#brightness, () => false);
                },
                () => {
                    this.#values.dispose();
                },
            ),
        );
    }

    #syncDevices(controls: NativeControls): void {
        const {output, input} = this.#mixer;
        this.#sink.text = output?.name ?? '';
        this.#source.text = input?.name ?? '';
        setMuted(controls.output.icon, output?.muted ?? false);
        setMuted(controls.input.icon, input?.muted ?? false);
    }

    #follow(bin: St.Bin, value: St.Label, muted: () => boolean): void {
        let gone = false;
        let slider: Disposables | null = null;
        const release = (): void => {
            slider?.dispose();
            slider = null;
        };
        this.#values.add(release);
        const attach = (): void => {
            release();
            if (gone) return;
            const item = bin.get_first_child();
            if (!(item instanceof QuickSlider)) {
                value.text = '';
                return;
            }
            const target = item.slider;
            const sync = (): void => {
                value.text = volumeLabel({level: target.value, muted: muted()});
            };
            const id = target.connect('notify::value', sync);
            const destroyId = target.connect('destroy', () => {
                slider = null;
            });
            const current = new Disposables();
            current.add(() => {
                target.disconnect(id);
                target.disconnect(destroyId);
            });
            slider = current;
            sync();
        };
        const valueId = value.connect('destroy', () => {
            gone = true;
            slider = null;
        });
        const binIds = [
            bin.connect('destroy', () => {
                gone = true;
                slider = null;
            }),
            bin.connect('child-added', attach),
            bin.connect('child-removed', attach),
        ];
        this.#values.add(() => {
            if (gone) return;
            value.disconnect(valueId);
            for (const id of binIds) bin.disconnect(id);
        });
        this.#values.add(this.#mixer.on('changed', attach));
        attach();
    }

    destroy(): void {
        this.#disposables.dispose();
        this.actor.destroy();
    }
}
