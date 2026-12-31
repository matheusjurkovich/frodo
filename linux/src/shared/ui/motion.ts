import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import type St from 'gi://St';
import {fitInside} from '../geometry.js';
import {springProgress} from '../spring.js';
import {FIRM_SPRING, SPRING} from '../spring.const.js';
import type {Spring} from '../spring.types.js';
import {
    DOUBLE_PROPERTIES,
    PIXEL_PROPERTIES,
    ROTATION,
    NATURAL_PROPERTIES,
    NATURAL_KEYS,
    SPRING_KEYS,
    BOTH_AXES,
    FADE_OUT_SCALE,
    FADE_OUT_MS,
    FADE_IN_SCALE,
    FADE_IN_MS,
    FADE_IN_DELAY_MS,
    ZOOM_DELAY_MS,
    SLIDE_PX,
    SLIDE_FADE_MS,
    REVEAL_OUT_MS,
    REVEAL_IN_MS,
    REVEAL_IN_DELAY_MS,
    FOLLOW_SAMPLE_FRAMES,
    SPIN_MS,
} from './motion.const.js';
import {motionScale, paced} from './motion-scale.js';
import type {SpringProps, Axes, Axis} from './motion.types.js';

function snakeCase(name: string): string {
    return name.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
}

function typedValue(property: string, value: number): GObject.Value {
    const typed = new GObject.Value();
    if (DOUBLE_PROPERTIES.has(property)) {
        typed.init(GObject.TYPE_DOUBLE);
        typed.set_double(value);
    } else if (PIXEL_PROPERTIES.has(property)) {
        typed.init(GObject.TYPE_INT);
        typed.set_int(Math.round(value));
    } else {
        typed.init(GObject.TYPE_FLOAT);
        typed.set_float(value);
    }
    return typed;
}

function readNumber(actor: Clutter.Actor, field: string): number {
    const value: unknown = Reflect.get(actor, field);
    return typeof value === 'number' ? value : 0;
}

export function springEase(actor: Clutter.Actor, props: SpringProps, spring: Spring, onComplete?: () => void): void {
    const scale = motionScale();
    const duration = Math.round(spring.ms * scale);
    const delay = Math.round((props.delay ?? 0) * scale);
    const targets = Object.entries(props)
        .filter((entry): entry is [string, number] => entry[0] !== 'delay' && typeof entry[1] === 'number')
        .map(([key, to]) => ({field: snakeCase(key), property: snakeCase(key).replaceAll('_', '-'), to}));
    for (const {property} of targets) actor.remove_transition(property);
    if (duration <= 0 || !actor.mapped) {
        for (const {field, to} of targets) Reflect.set(actor, field, to);
        onComplete?.();
        return;
    }
    const times = Array.from({length: SPRING_KEYS - 1}, (_, index) => (index + 1) / SPRING_KEYS);
    let remaining = targets.length;
    let interrupted = false;
    for (const {field, property, to} of targets) {
        const from = readNumber(actor, field);
        const settles = spring.damping >= 1;
        const transition = settles
            ? new Clutter.PropertyTransition({
                  property_name: property,
                  duration,
                  delay,
                  progress_mode: Clutter.AnimationMode.EASE_OUT_CUBIC,
              })
            : new Clutter.KeyframeTransition({property_name: property, duration, delay, progress_mode: Clutter.AnimationMode.LINEAR});
        transition.remove_on_complete = true;
        transition.set_from(typedValue(property, from));
        transition.set_to(typedValue(property, to));
        if (transition instanceof Clutter.KeyframeTransition) {
            transition.set_key_frames(times);
            transition.set_values(times.map(time => typedValue(property, from + (to - from) * springProgress(spring.damping, time))));
            transition.set_modes(times.map(() => Clutter.AnimationMode.LINEAR));
        }
        transition.connect('stopped', (_transition, finished) => {
            if (finished) Reflect.set(actor, field, to);
            else interrupted = true;
            remaining--;
            if (remaining === 0 && !interrupted) onComplete?.();
        });
        actor.add_transition(property, transition);
    }
    if (targets.length === 0) onComplete?.();
}

function axesOf(axes: Axes): Axis[] {
    return (['width', 'height'] as const).filter(axis => axes[axis]);
}

function setAxis(actor: Clutter.Actor, axis: Axis, value: number, natural: boolean): void {
    if (natural && axis === 'width') {
        if (value < 0) actor.natural_width_set = false;
        else actor.natural_width = value;
    } else if (natural) {
        if (value < 0) actor.natural_height_set = false;
        else actor.natural_height = value;
    } else if (axis === 'width') actor.width = value;
    else actor.height = value;
}

export function morphSize(
    actor: Clutter.Actor,
    change: () => void,
    spring: Spring,
    axes: Axes = BOTH_AXES,
    within: Clutter.Actor | null = null,
): void {
    const natural = within !== null;
    const animate = actor.mapped;
    const box = actor.allocation;
    const from = animate ? {width: box.get_width(), height: box.get_height()} : {width: 0, height: 0};
    const outerFrom = within?.allocation.get_height() ?? 0;
    const listed = axesOf(axes);
    for (const axis of listed) {
        actor.remove_transition(natural ? NATURAL_PROPERTIES[axis] : axis);
        setAxis(actor, axis, -1, natural);
    }
    change();
    if (!animate) return;
    const [, width] = actor.get_preferred_width(-1);
    const [, height] = actor.get_preferred_height(axes.width ? width : from.width);
    const outerTarget = within ? within.get_preferred_height(within.allocation.get_width())[1] : 0;
    const target = {width, height: within ? fitInside(height, outerTarget, outerFrom, from.height) : height};
    const changed = listed.filter(axis => Math.round(from[axis]) !== Math.round(target[axis]));
    if (changed.length === 0) return;
    const props: SpringProps = {};
    for (const axis of changed) {
        setAxis(actor, axis, from[axis], natural);
        props[natural ? NATURAL_KEYS[axis] : axis] = target[axis];
    }
    springEase(actor, props, spring, () => {
        for (const axis of changed) setAxis(actor, axis, -1, natural);
    });
}

export function settle(actor: Clutter.Actor): void {
    actor.remove_all_transitions();
    actor.set({opacity: 255, translation_x: 0, translation_y: 0, scale_x: 1, scale_y: 1});
}

export function spin(actor: Clutter.Actor): () => void {
    if (motionScale() === 0) return () => undefined;
    actor.remove_transition(ROTATION);
    actor.set_pivot_point(0.5, 0.5);
    actor.rotation_angle_z = 0;
    const loop = new Clutter.PropertyTransition({
        property_name: ROTATION,
        duration: SPIN_MS,
        progress_mode: Clutter.AnimationMode.LINEAR,
        repeat_count: -1,
    });
    loop.set_from(typedValue(ROTATION, 0));
    loop.set_to(typedValue(ROTATION, 360));
    actor.add_transition(ROTATION, loop);
    return () => {
        const angle = actor.rotation_angle_z % 360;
        actor.remove_transition(ROTATION);
        actor.rotation_angle_z = angle;
        actor.ease_property(
            ROTATION,
            360,
            paced({
                duration: Math.round(((360 - angle) / 360) * SPIN_MS),
                mode: Clutter.AnimationMode.EASE_OUT_QUAD,
                onStopped: () => {
                    actor.rotation_angle_z = 0;
                },
            }),
        );
    };
}

export function fadeOut(actor: Clutter.Actor, onGone: () => void): void {
    if (!actor.mapped) {
        onGone();
        return;
    }
    actor.remove_all_transitions();
    actor.set_pivot_point(0.5, 0.5);
    actor.ease(
        paced({
            opacity: 0,
            scaleX: FADE_OUT_SCALE,
            scaleY: FADE_OUT_SCALE,
            duration: FADE_OUT_MS,
            mode: Clutter.AnimationMode.EASE_OUT_QUAD,
            onComplete: onGone,
        }),
    );
}

export function fadeIn(actor: Clutter.Actor): void {
    if (!actor.mapped) {
        settle(actor);
        return;
    }
    actor.remove_all_transitions();
    actor.set_pivot_point(0.5, 0.5);
    actor.set({opacity: 0, scale_x: FADE_IN_SCALE, scale_y: FADE_IN_SCALE});
    actor.ease(paced({opacity: 255, duration: FADE_IN_MS, delay: FADE_IN_DELAY_MS, mode: Clutter.AnimationMode.EASE_OUT_QUAD}));
    springEase(actor, {scaleX: 1, scaleY: 1, delay: ZOOM_DELAY_MS}, FIRM_SPRING);
}

export function slideOut(actor: Clutter.Actor, direction: 1 | -1, onGone: () => void): void {
    if (!actor.mapped) {
        onGone();
        return;
    }
    springEase(actor, {translationX: -direction * SLIDE_PX}, SPRING);
    actor.ease(paced({opacity: 0, duration: SLIDE_FADE_MS, mode: Clutter.AnimationMode.EASE_OUT_QUAD, onComplete: onGone}));
}

export function slideIn(actor: Clutter.Actor, direction: 1 | -1): void {
    if (!actor.mapped) {
        settle(actor);
        return;
    }
    actor.remove_all_transitions();
    actor.set({translation_x: direction * SLIDE_PX, opacity: 0});
    springEase(actor, {translationX: 0}, SPRING);
    actor.ease(paced({opacity: 255, duration: SLIDE_FADE_MS, mode: Clutter.AnimationMode.EASE_OUT_QUAD}));
}

function naturalHeight(actor: St.Widget, width: number): number {
    const node = actor.get_theme_node();
    const [min, natural] = actor.layout_manager.get_preferred_height(actor, node.adjust_for_width(width));
    return node.adjust_preferred_height(min, natural)[1];
}

function follow(actor: St.Widget, from: number, onDone?: () => void): void {
    const width = actor.allocation.get_width();
    const to = naturalHeight(actor, width);
    const release = (): void => {
        actor.set({height: -1, clip_to_allocation: false});
        onDone?.();
    };
    if (Math.round(from) === Math.round(to)) {
        release();
        return;
    }
    actor.set({height: from, clip_to_allocation: true});
    springEase(actor, {height: to}, SPRING, release);
    let frames = 0;
    actor.get_transition('height')?.connect('new-frame', () => {
        frames++;
        if (frames % FOLLOW_SAMPLE_FRAMES === 0 && Math.abs(naturalHeight(actor, width) - to) >= 1) follow(actor, actor.height, onDone);
    });
}

export function swap(actor: St.Widget, direction: 1 | -1, change: () => void, axis: 'x' | 'y' = 'x'): void {
    const frame = actor.get_parent();
    if (!actor.mapped || !frame) {
        settle(actor);
        actor.set({height: -1, clip_to_allocation: false});
        change();
        return;
    }
    const from = actor.allocation.get_height();
    actor.remove_all_transitions();
    actor.set({height: -1, opacity: 0, translation_x: 0, translation_y: 0});
    change();
    const offset = direction * SLIDE_PX;
    frame.clip_to_allocation = true;
    const release = (): void => {
        frame.clip_to_allocation = false;
    };
    if (axis === 'x') {
        actor.translation_x = offset;
        springEase(actor, {translationX: 0}, SPRING, release);
    } else {
        actor.translation_y = offset;
        springEase(actor, {translationY: 0}, SPRING, release);
    }
    actor.ease(paced({opacity: 255, duration: SLIDE_FADE_MS, mode: Clutter.AnimationMode.EASE_OUT_QUAD}));
    follow(actor, from);
}

export function reveal(actor: St.Widget, show: boolean, onDone?: () => void): void {
    const growing = actor.get_transition('height') !== null;
    if (show ? actor.visible && !growing : !actor.visible) {
        onDone?.();
        return;
    }
    const from = actor.visible ? actor.allocation.get_height() : 0;
    actor.remove_transition('height');
    if (!show) {
        if (!actor.mapped) {
            actor.hide();
            actor.set({height: -1, clip_to_allocation: false, opacity: 255});
            onDone?.();
            return;
        }
        actor.set({height: from, clip_to_allocation: true});
        springEase(actor, {height: 0}, FIRM_SPRING, () => {
            actor.hide();
            actor.set({height: -1, clip_to_allocation: false, opacity: 255});
            onDone?.();
        });
        actor.ease(paced({opacity: 0, duration: REVEAL_OUT_MS, mode: Clutter.AnimationMode.EASE_OUT_QUAD}));
        return;
    }
    const hidden = !actor.visible;
    actor.height = -1;
    actor.show();
    if (!actor.mapped) {
        settle(actor);
        actor.clip_to_allocation = false;
        onDone?.();
        return;
    }
    if (hidden) actor.opacity = 0;
    follow(actor, from, onDone);
    actor.ease(paced({opacity: 255, duration: REVEAL_IN_MS, delay: REVEAL_IN_DELAY_MS, mode: Clutter.AnimationMode.EASE_OUT_QUAD}));
}
