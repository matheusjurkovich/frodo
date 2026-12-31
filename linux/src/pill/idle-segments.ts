import Clutter from 'gi://Clutter';
import Pango from 'gi://Pango';
import St from 'gi://St';
import {formatClock, formatDate, percentLabel} from '../shared/format.js';
import {formatRam} from '../features/system/memory.js';
import type {ClosedItem} from '../settings/schema-values.types.js';
import {
    extensionIndicators,
    networkIndicator,
    onIndicatorsChanged,
    otherSystemIndicators,
    systemIndicator,
} from '../shared/shell-internals.js';
import type {Level} from '../shared/level.types.js';
import {dimLabel, label} from '../shared/ui/layout.js';
import {frodoIcon} from '../shared/ui/icons.js';
import {QUOTA_ITEMS} from './closed-items.const.js';
import {mediaCaption, nowPlaying} from './media-item.js';
import type {PillMedia} from './media-item.types.js';
import {isQuotaItem, quotaItemShown, quotaSuffix} from './closed-items.js';
import type {QuotaItem, TextItem} from './closed-items.types.js';
import type {Segment, SegmentContext} from './idle-view.types.js';
import {quotaReading} from './quota-reading.js';
import type {QuotaSources, UsageReading} from './quota-reading.types.js';
import {UsageSegment} from './usage-segment.js';
import {t} from '../shared/i18n/i18n.js';

function present(actor: Clutter.Actor | null): Clutter.Actor[] {
    return actor ? [actor] : [];
}

function reading(item: QuotaItem, {settings, claude, codex, gemini}: SegmentContext): UsageReading | null {
    const sources: QuotaSources = {
        claude,
        codex,
        gemini,
        providerEnabled: provider => settings.providerEnabled(provider),
        showRemaining: settings.claudeShowRemaining,
    };
    return quotaReading(item, sources, Date.now());
}

export function itemText(item: TextItem, context: SegmentContext): string {
    switch (item) {
        case 'battery': {
            const {battery} = context.state;
            return t.pill.battery(battery ? percentLabel(battery.percent) : '—');
        }
        case 'ram':
            return formatRam(context.state.memory, context.settings.ramPercent);
        default: {
            const {name} = QUOTA_ITEMS[item];
            const current = reading(item, context);
            return current ? `${name} ${percentLabel(current.percent)}${quotaSuffix(item)}` : `${name} —`;
        }
    }
}

export function itemLevel(item: TextItem, context: SegmentContext): Level | null {
    return isQuotaItem(item) ? (reading(item, context)?.level ?? null) : null;
}

function clockSegment(): Segment {
    const clock = new St.Label({style_class: 'frodo-clock', y_align: Clutter.ActorAlign.CENTER});
    return {
        actor: clock,
        isVisible: () => true,
        update: () => {
            clock.text = formatClock();
        },
    };
}

function dateSegment(): Segment {
    const date = label('', 'frodo-pill-date');
    return {
        actor: date,
        isVisible: () => true,
        update: () => {
            date.text = formatDate(new Date());
        },
    };
}

function notificationsSegment({bridge}: SegmentContext): Segment {
    const box = new St.BoxLayout({style_class: 'frodo-pill-notifications', y_align: Clutter.ActorAlign.CENTER});
    const count = label('', 'frodo-pill-count');
    box.add_child(new St.Icon({gicon: frodoIcon('bell'), style_class: 'frodo-pill-status-icon'}));
    box.add_child(count);
    return {
        actor: box,
        isVisible: () => bridge.count > 0,
        update: () => {
            count.text = String(bridge.count);
        },
    };
}

function githubSegment({github}: SegmentContext): Segment {
    const box = new St.BoxLayout({style_class: 'frodo-pill-github-count', y_align: Clutter.ActorAlign.CENTER});
    const count = label('', 'frodo-pill-count');
    box.add_child(new St.Icon({gicon: frodoIcon('github'), style_class: 'frodo-pill-status-icon'}));
    box.add_child(count);
    const hasData = (): boolean => github.status === 'ok' || github.status === 'offline' || github.status === 'error';
    return {
        actor: box,
        isVisible: () => hasData() && github.alertCount > 0,
        update: () => {
            count.text = String(github.alertCount);
        },
    };
}

function iconMargins(source: Clutter.Actor): [left: number, right: number] {
    const shown = source.get_children().filter(child => child.visible);
    return [shown[0]?.margin_left ?? 0, shown.at(-1)?.margin_right ?? 0];
}

function cloneSegment({built, refresh, rebuild}: SegmentContext, read: () => Clutter.Actor[]): Segment {
    const sources = read();
    const box = new St.BoxLayout({style_class: 'frodo-system-icons', y_align: Clutter.ActorAlign.CENTER});
    const clones = sources.map(source => {
        const clone = new Clutter.Clone({source});
        const frame = new Clutter.Actor({y_align: Clutter.ActorAlign.CENTER});
        frame.add_child(clone);
        box.add_child(frame);
        return {source, clone, frame};
    });
    for (const source of sources)
        for (const property of ['visible', 'width', 'height']) built.signal(source, source.connect(`notify::${property}`, refresh));
    built.add(
        onIndicatorsChanged(() => {
            const current = read();
            if (current.length !== sources.length || current.some((source, index) => source !== sources[index])) rebuild();
        }),
    );
    return {
        actor: box,
        isVisible: () => sources.some(source => source.visible),
        update: () => {
            for (const {source, clone, frame} of clones) {
                const {visible, width, height} = source;
                const sized = width > 0 && height > 0;
                const [left, right] = sized && sources.length === 1 ? iconMargins(source) : [0, 0];
                frame.visible = visible;
                clone.set_position(-left, 0);
                clone.set_size(sized ? width : -1, sized ? height : -1);
                frame.set_size(sized ? width - left - right : -1, sized ? height : -1);
            }
        },
    };
}

function ramSegment(context: SegmentContext): Segment {
    const box = new St.BoxLayout({style_class: 'frodo-pill-ram', y_align: Clutter.ActorAlign.CENTER});
    const text = dimLabel();
    box.add_child(new St.Icon({gicon: frodoIcon('memory'), style_class: 'frodo-pill-status-icon', y_align: Clutter.ActorAlign.CENTER}));
    box.add_child(text);
    box.accessible_name = t.pill.ram;
    return {
        actor: box,
        isVisible: () => true,
        update: () => {
            text.text = itemText('ram', context);
        },
    };
}

function mediaSegment({media, spotify, soloist, settings, built, refresh}: SegmentContext): Segment {
    const box = new St.BoxLayout({style_class: 'frodo-pill-media', y_align: Clutter.ActorAlign.CENTER});
    const cover = new St.Bin({
        style_class: 'frodo-pill-media-cover frodo-pill-media-cover-empty',
        child: new St.Icon({gicon: frodoIcon('music')}),
        y_align: Clutter.ActorAlign.CENTER,
    });
    const text = label('', 'frodo-pill-media-text');
    text.clutter_text.ellipsize = Pango.EllipsizeMode.END;
    box.add_child(cover);
    box.add_child(text);
    let coverUrl: string | null = null;
    let release: (() => void) | null = null;
    const followSpotify = (): void => {
        if (soloist.running && !release) release = spotify.watch();
        else if (!soloist.running && release) {
            release();
            release = null;
        }
    };
    built.add(
        soloist.on('changed', () => {
            followSpotify();
            refresh();
        }),
    );
    built.add(spotify.on('changed', refresh));
    built.add(() => {
        release?.();
        release = null;
    });
    followSpotify();
    const current = (): PillMedia | null => nowPlaying(media.current, spotify.player);
    return {
        actor: box,
        isVisible: () => current() !== null,
        update: () => {
            const playing = current();
            if (!playing) return;
            text.text = mediaCaption(playing, settings.pillMedia);
            text.visible = text.text !== '';
            box.accessible_name = playing.title;
            if (playing.coverUrl === coverUrl) return;
            coverUrl = playing.coverUrl;
            const empty = coverUrl === '';
            cover.style = empty ? null : `background-image: url(${JSON.stringify(coverUrl)});`;
            cover.child.visible = empty;
            if (empty) cover.add_style_class_name('frodo-pill-media-cover-empty');
            else cover.remove_style_class_name('frodo-pill-media-cover-empty');
        },
    };
}

function usageSegment(item: QuotaItem, context: SegmentContext): Segment {
    const {provider} = QUOTA_ITEMS[item];
    const usage = new UsageSegment(provider, item);
    return {
        actor: usage.actor,
        isVisible: () => quotaItemShown(item, other => context.settings.providerEnabled(other)),
        update: () => {
            usage.setReading(reading(item, context));
        },
    };
}

export function createSegment(item: ClosedItem, context: SegmentContext): Segment {
    if (isQuotaItem(item)) return usageSegment(item, context);
    switch (item) {
        case 'clock':
            return clockSegment();
        case 'date':
            return dateSegment();
        case 'notifications':
            return notificationsSegment(context);
        case 'network':
            return cloneSegment(context, () => present(networkIndicator()));
        case 'bluetooth':
        case 'volume':
        case 'microphone':
        case 'do-not-disturb':
            return cloneSegment(context, () => present(systemIndicator(item)));
        case 'system':
            return cloneSegment(context, otherSystemIndicators);
        case 'extensions':
            return cloneSegment(context, extensionIndicators);
        case 'battery':
            return cloneSegment(context, () => present(systemIndicator('battery')));
        case 'ram':
            return ramSegment(context);
        case 'github':
            return githubSegment(context);
        case 'media':
            return mediaSegment(context);
    }
}
