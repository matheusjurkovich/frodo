import Clutter from 'gi://Clutter';
import St from 'gi://St';
import type * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import {Disposables} from '../shared/disposables.js';
import type {Disposer} from '../shared/disposables.types.js';
import {watchTopEdge} from '../shared/shell-internals.js';
import {HoverIntent} from './hover-intent.js';
import type {IslandPointerDependencies} from './island-pointer.types.js';

function pressedButton(event: Clutter.Event, root: Clutter.Actor): boolean {
    for (let actor: Clutter.Actor | null = global.stage.get_event_actor(event); actor && actor !== root; actor = actor.get_parent())
        if (actor instanceof St.Button) return true;
    return false;
}

export class IslandPointer {
    readonly #dependencies: IslandPointerDependencies;
    readonly #disposables = new Disposables();
    readonly #intent: HoverIntent;
    #edgeWatch: Disposer | null = null;

    constructor(dependencies: IslandPointerDependencies) {
        this.#dependencies = dependencies;
        const {pill, panel, tongue, settings} = dependencies;
        this.#intent = this.#disposables.own(
            new HoverIntent({
                isOpen: () => dependencies.isOpen(),
                openedBy: () => dependencies.openedBy(),
                covered: () => dependencies.covered(),
                hasAction: () => pill.hasAction,
                openOnHover: () => settings.openOnHover,
                autoClose: () => settings.autoClose,
                panelHovered: () => panel.hover,
                keyboardInside: () => {
                    const focus = global.stage.key_focus;
                    return focus !== null && focus !== panel && panel.contains(focus);
                },
                open: reason => {
                    dependencies.open(reason);
                },
                close: () => {
                    dependencies.close();
                },
            }),
        );
        const actor = pill.actor;
        this.#disposables.signal(
            actor,
            actor.connect('notify::hover', () => {
                this.#intent.pillHover(actor.hover);
            }),
        );
        this.#disposables.signal(
            actor,
            actor.connect('button-press-event', (_actor, event) => {
                if (pressedButton(event, actor)) return Clutter.EVENT_PROPAGATE;
                if (event.get_button() === Clutter.BUTTON_PRIMARY && !pill.activate()) dependencies.open('click');
                return Clutter.EVENT_STOP;
            }),
        );
        this.#disposables.signal(
            actor,
            actor.connect('button-release-event', (_actor, event) =>
                pressedButton(event, actor) ? Clutter.EVENT_PROPAGATE : Clutter.EVENT_STOP,
            ),
        );
        this.#disposables.signal(
            tongue,
            tongue.connect('notify::hover', () => {
                this.#intent.tongueHover(tongue.hover);
            }),
        );
        this.#disposables.signal(
            tongue,
            tongue.connect('button-press-event', () => {
                dependencies.open('click');
                return Clutter.EVENT_STOP;
            }),
        );
        this.watchTopEdge();
        this.#disposables.add(() => {
            this.#edgeWatch?.();
            this.#edgeWatch = null;
        });
        this.#disposables.signal(
            panel,
            panel.connect('notify::hover', () => {
                this.syncPanel();
            }),
        );
        this.#disposables.signal(
            global.stage,
            global.stage.connect('notify::key-focus', () => {
                this.syncPanel();
            }),
        );
    }

    hold(menu: PopupMenu.PopupMenu): Disposer {
        let release: Disposer | null = null;
        const id = menu.connect('open-state-changed', (_menu, open) => {
            if (open === (release !== null)) return;
            if (open) release = this.#intent.hold();
            else {
                release?.();
                release = null;
            }
        });
        return () => {
            menu.disconnect(id);
            release?.();
            release = null;
        };
    }

    cancelOpen(): void {
        this.#intent.cancelOpen();
    }

    cancel(): void {
        this.#intent.cancel();
    }

    watchTopEdge(): void {
        this.#edgeWatch?.();
        this.#edgeWatch = null;
        const span = this.#dependencies.placement.topEdge();
        if (!span) return;
        this.#edgeWatch = watchTopEdge(span, () => {
            this.#intent.edgeHit();
        });
    }

    syncPanel(): void {
        this.#intent.syncPanel();
    }

    destroy(): void {
        this.#disposables.dispose();
    }
}
