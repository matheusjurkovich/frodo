import type Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import St from 'gi://St';
import type {Disposer} from '../disposables.types.js';
import {language, t} from '../i18n/i18n.js';
import {systemLanguage} from '../i18n/language.js';
import {NativeText, nativeTranslator} from '../native-texts.js';
import type {NativeTextId, NativeTranslate} from '../native-texts.types.js';
import {holdsOutsideName, nativeLookup} from '../shell-internals.js';
import type {LabelTranslate} from './native-labels.types.js';

export function nativeTranslation(ids?: readonly NativeTextId[]): NativeTranslate | null {
    return systemLanguage(GLib.get_language_names()) === language() ? null : nativeTranslator(nativeLookup(), t.native, ids);
}

function follow(actor: St.Widget, signal: string, read: () => string, write: (text: string) => void, translate: NativeTranslate): Disposer {
    const text = new NativeText(read(), translate);
    const sync = (): void => {
        text.update(read());
        if (text.shown !== read()) write(text.shown);
    };
    const id = actor.connect(signal, sync);
    sync();
    return () => {
        actor.disconnect(id);
        if (text.original !== read()) write(text.original);
    };
}

export function relabel(root: Clutter.Actor, translate: LabelTranslate): Disposer {
    const bound = new Map<Clutter.Actor, Disposer>();
    const visit = (actor: Clutter.Actor): void => {
        if (bound.has(actor)) return;
        const undo: Disposer[] = [];
        const ids = [
            actor.connect('child-added', (_parent, child: Clutter.Actor) => {
                visit(child);
            }),
            actor.connect('destroy', () => {
                bound.delete(actor);
            }),
        ];
        undo.push(() => {
            for (const id of ids) actor.disconnect(id);
        });
        if (actor instanceof St.Label) {
            const label = actor;
            undo.push(
                follow(
                    label,
                    'notify::text',
                    () => label.text,
                    text => {
                        label.text = text;
                    },
                    shown => (holdsOutsideName(label) ? null : translate(shown, label, 'text')),
                ),
            );
        }
        if (actor instanceof St.Widget) {
            const widget = actor as St.Widget;
            undo.push(
                follow(
                    widget,
                    'notify::accessible-name',
                    () => widget.accessible_name || '',
                    name => {
                        widget.accessible_name = name;
                    },
                    shown => (holdsOutsideName(widget) ? null : translate(shown, widget, 'name')),
                ),
            );
        }
        bound.set(actor, () => {
            for (const dispose of undo) dispose();
        });
        for (const child of actor.get_children()) visit(child);
    };
    visit(root);
    return () => {
        for (const dispose of [...bound.values()]) dispose();
        bound.clear();
    };
}
