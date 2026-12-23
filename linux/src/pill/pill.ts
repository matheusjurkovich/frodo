import Clutter from 'gi://Clutter';
import St from 'gi://St';
import {sameSubject} from './activity-subject.js';
import type {FrodoSettings} from '../settings/frodo-settings.js';
import type {TabId} from '../settings/schema-values.types.js';
import type {TabTarget} from '../shared/tab-target.types.js';
import {Disposables} from '../shared/disposables.js';
import {Emitter} from '../shared/emitter.js';
import {PILL_SOFT_SPRING, PILL_SPRING} from '../shared/spring.const.js';
import {fadeIn, fadeOut, morphSize, settle} from '../shared/ui/motion.js';
import {BOTH_AXES} from '../shared/ui/motion.const.js';
import type {ActivityFeed} from './activity-feed.js';
import type {PillActivity} from './activity-feed.types.js';
import {ActivityView} from './activity-view.js';
import {IdleView} from './idle-view.js';
import {PeekView} from './peek-view.js';
import {FAULT_TONES} from './fault.const.js';
import {DECISION_CLASSES, FAULT_CLASSES, STATE_CLASSES} from './pill.const.js';
import type {PillDependencies} from './pill.types.js';
import {onSurfaceStyleChanged, surfaceClasses, surfaceStyle} from './surface-style.js';

function disarm(actor: Clutter.Actor): void {
    actor.reactive = false;
    for (const child of actor.get_children()) disarm(child);
}

export class Pill extends Emitter<{rebuilt: []}> {
    readonly actor = new St.Widget({
        style_class: 'frodo-pill',
        layout_manager: new Clutter.BinLayout(),
        reactive: true,
        track_hover: true,
    });

    readonly #feed: ActivityFeed;
    readonly #settings: FrodoSettings;
    readonly #idle: IdleView;
    readonly #activity: ActivityView;
    readonly #peek = new PeekView();
    readonly #disposables = new Disposables();
    #shown: PillActivity | null = null;
    #vertical = false;
    #peeking = false;

    constructor({
        settings,
        state,
        claude,
        codex,
        gemini,
        bridge,
        feed,
        recording,
        sessions,
        media,
        github,
        spotify,
        soloist,
        actions,
    }: PillDependencies) {
        super();
        this.#feed = feed;
        this.#settings = settings;
        this.#idle = new IdleView({settings, state, claude, codex, gemini, bridge, github, media, spotify, soloist});
        this.#activity = new ActivityView({recording, sessions, media, spotify, github, notifications: feed, actions});
        this.actor.add_child(this.#idle.actor);
        this.actor.add_child(this.#activity.actor);
        this.actor.add_child(this.#peek.actor);

        this.#disposables.add(
            this.#idle.on('rebuilt', () => {
                this.emit('rebuilt');
            }),
        );
        this.#disposables.add(
            feed.on('changed', () => {
                this.#sync();
            }),
        );
        this.#disposables.add(
            onSurfaceStyleChanged(settings, () => {
                this.#syncStyle();
            }),
        );
        this.#sync();
    }

    get wantsMemory(): boolean {
        return this.#idle.wantsMemory;
    }

    get hasAction(): boolean {
        return this.#activity.hasAction;
    }

    get clickTarget(): TabTarget | null {
        return this.#activity.clickTarget;
    }

    get clickTab(): TabId | null {
        return this.#activity.clickTab;
    }

    setVertical(vertical: boolean): void {
        if (vertical === this.#vertical) return;
        this.#vertical = vertical;
        this.#idle.setVertical(vertical);
        const current = this.#feed.current;
        if (current) this.#activity.show(current, vertical, this.#feed.queue);
        this.#syncStyle();
    }

    get peeking(): boolean {
        return this.#peeking;
    }

    setPeek(seconds: number | null): void {
        const peeking = seconds !== null;
        if (!peeking && !this.#peeking) return;
        this.#peeking = peeking;
        if (peeking) this.#peek.start(seconds);
        else {
            this.#peek.stop();
            this.rearm();
        }
        this.#idle.actor.visible = !peeking && this.#feed.current === null;
        this.#activity.actor.visible = !peeking;
        this.#syncStyle();
    }

    activate(): boolean {
        return this.#activity.activate();
    }

    rearm(): void {
        this.#activity.rearm();
    }

    #sync(): void {
        const next = this.#feed.current;
        const previous = this.#shown;
        this.#shown = next;
        const apply = (): void => {
            this.#idle.actor.visible = next === null && !this.#peeking;
            if (next === null) this.#idle.refresh();
            if (next) this.#activity.show(next, this.#vertical, this.#feed.queue);
            else this.#activity.clear();
            this.#syncStyle();
        };
        if (sameSubject(previous, next)) {
            morphSize(this.actor, apply, PILL_SOFT_SPRING, BOTH_AXES);
            return;
        }
        const outgoing = previous === null ? this.#idle.actor : this.#activity.takeContent();
        morphSize(this.actor, apply, PILL_SPRING, BOTH_AXES);
        if (outgoing === this.#idle.actor) {
            outgoing.show();
            fadeOut(outgoing, () => {
                outgoing.hide();
                settle(outgoing);
            });
        } else if (outgoing) {
            disarm(outgoing);
            this.#activity.actor.insert_child_below(outgoing, null);
            fadeOut(outgoing, () => {
                outgoing.destroy();
            });
        }
        const incoming = next === null ? this.#idle.actor : this.#activity.content;
        if (incoming) fadeIn(incoming);
    }

    #syncStyle(): void {
        const current = this.#feed.current;
        const kind = current?.kind;
        const classes = ['frodo-pill'];
        if (this.#vertical) classes.push('frodo-pill-vertical');
        let state: string | undefined | false | null = kind && STATE_CLASSES[kind];
        if (current?.kind === 'decision') state = DECISION_CLASSES[current.decided.decision];
        else if (current?.kind === 'fault') state = FAULT_CLASSES[FAULT_TONES[current.fault]];
        else if (current?.kind === 'github') state = `frodo-pill-github-${current.pr.kind}`;
        if (state && !this.#peeking) classes.push(state);
        if (this.#activity.hasAction && !this.#peeking) classes.push('frodo-pill-action');
        if (this.#activity.leadsRound && !this.#peeking && !this.#vertical) classes.push('frodo-pill-lead');
        if (this.#peeking) classes.push('frodo-pill-peeking');
        classes.push(...surfaceClasses(surfaceStyle(this.#settings)));
        this.actor.style_class = classes.join(' ');
    }

    destroy(): void {
        this.#disposables.dispose();
        this.#idle.destroy();
        this.#activity.destroy();
        this.#peek.destroy();
        this.clearListeners();
        this.actor.destroy();
    }
}
