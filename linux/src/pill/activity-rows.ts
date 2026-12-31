import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import Pango from 'gi://Pango';
import St from 'gi://St';
import {ellipsize, formatClock, formatSpan, formatTimer, formatUntil, secondsSince} from '../shared/format.js';
import {clamp} from '../shared/geometry.js';
import {iconButton, textButton} from '../shared/ui/buttons.js';
import {frodoIcon} from '../shared/ui/icons.js';
import {column, label, wrappedLabel} from '../shared/ui/layout.js';
import {PROVIDER_ICONS} from '../shared/ui/provider-tile.const.js';
import {SegmentBar} from '../shared/ui/segment-bar.js';
import {PROVIDER_NAMES} from '../shared/ai-provider.const.js';
import {stepLabel} from '../features/claude/claude-sessions.js';
import type {Decision} from '../features/claude/claude-sessions.types.js';
import {alertTitle} from '../features/github/github.js';
import type {PillActivity} from './activity-feed.types.js';
import {
    APP_CHARS,
    ARTIST_CHARS,
    BRANCH_CHARS,
    COMMAND_CHARS,
    MINUTE_TICK_SECONDS,
    REPO_CHARS,
    EQUALIZER_BARS,
    STEP_CHARS,
    SUMMARY_CHARS,
    TICK_SECONDS,
    TITLE_CHARS,
    TRACK_CHARS,
} from './activity-rows.const.js';
import type {ActivityRow} from './activity-rows.types.js';
import type {ActivityServices, Of} from './activity-view.types.js';
import {Avatar} from './avatar.js';
import {FAULT_TABS, FAULT_TARGETS} from './fault.const.js';
import {meetingPlatform} from './meeting-platform.js';
import {requestOrigin, requestText} from './shown-request.js';
import {volumeLevel} from './volume-level.js';
import {t} from '../shared/i18n/i18n.js';

function icon(gicon: Gio.Icon, styleClass = ''): St.Icon {
    return new St.Icon({gicon, style_class: `frodo-pill-icon ${styleClass}`.trim(), y_align: Clutter.ActorAlign.CENTER});
}

function circle(glyph: St.Icon, styleClass: string): St.Bin {
    return new St.Bin({style_class: `frodo-pill-circle ${styleClass}`, child: glyph, y_align: Clutter.ActorAlign.CENTER});
}

function twoLines(first: St.Label, second: St.Label): St.BoxLayout {
    const text = column('frodo-pill-text');
    text.y_align = Clutter.ActorAlign.CENTER;
    text.add_child(first);
    text.add_child(second);
    return text;
}

function styled(button: St.Button, styleClass: string): St.Button {
    button.add_style_class_name(styleClass);
    return button;
}

function row(children: Clutter.Actor[], extra: Partial<ActivityRow> = {}): ActivityRow {
    return {children, hasAction: false, clickTab: null, clickTarget: null, activate: null, tick: null, refresh: null, ...extra};
}

function recordingRow({startedAt}: Of<'recording'>, services: ActivityServices): ActivityRow {
    const elapsed = label('', 'frodo-pill-title frodo-pill-recording-time');
    const stop = textButton(
        t.pill.stopRecording,
        () => {
            services.recording.stop();
        },
        'danger',
        frodoIcon('stop'),
    );
    return row(
        [
            new St.Widget({style_class: 'frodo-pill-dot', y_align: Clutter.ActorAlign.CENTER}),
            label(t.pill.recording, 'frodo-pill-title'),
            elapsed,
            stop,
        ],
        {
            hasAction: true,
            tick: {
                seconds: TICK_SECONDS,
                update: () => {
                    elapsed.text = formatTimer(secondsSince(startedAt, Date.now()));
                },
            },
        },
    );
}

function permissionRow(activity: Of<'claude-permission'>, services: ActivityServices, armed: () => boolean): ActivityRow {
    const {session, request} = activity;
    const command = wrappedLabel(
        ellipsize(requestText(request), COMMAND_CHARS),
        'frodo-pill-title frodo-pill-command frodo-mono',
        Pango.WrapMode.WORD_CHAR,
    );
    command.clutter_text.ellipsize = Pango.EllipsizeMode.END;
    const text = twoLines(command, label(requestOrigin(activity), 'frodo-pill-detail frodo-pill-detail-waiting'));
    text.x_expand = false;
    const choice = (caption: string, decision: Decision): St.Button =>
        styled(
            textButton(
                caption,
                () => {
                    if (armed()) services.sessions.decide(request, decision);
                },
                'ghost',
            ),
            `frodo-pill-${decision}`,
        );
    const deny = choice(t.pill.deny, 'deny');
    deny.set({x_expand: true, x_align: Clutter.ActorAlign.END});
    return row(
        [
            circle(icon(frodoIcon(PROVIDER_ICONS[session.provider])), 'frodo-pill-circle-waiting'),
            text,
            deny,
            choice(t.pill.allowOnce, 'allow'),
        ],
        {
            hasAction: true,
            clickTab: 'claude',
            activate: () => {
                openSession(session.sessionId, services);
            },
        },
    );
}

function openSession(sessionId: string, services: ActivityServices): void {
    if (!services.sessions.focus(sessionId)) services.actions.openTab('claude');
}

function decisionDetails({request, session, decision}: Of<'decision'>['decided']): Clutter.Actor[] {
    if (decision !== 'allow')
        return [label(session ? t.pill.assistantTriesAgain(PROVIDER_NAMES[session.provider]) : t.pill.aiTriesAgain, 'frodo-pill-detail')];
    const command = label(ellipsize(request.summary, SUMMARY_CHARS), 'frodo-pill-detail frodo-mono');
    return session ? [command, label(ellipsize(session.repo, REPO_CHARS), 'frodo-pill-detail')] : [command];
}

function decisionRow({decided}: Of<'decision'>): ActivityRow {
    const allowed = decided.decision === 'allow';
    return row(
        [
            icon(frodoIcon(allowed ? 'check' : 'close'), 'frodo-pill-decision-icon'),
            label(allowed ? t.pill.allowedOnce : t.pill.denied, 'frodo-pill-title'),
            ...decisionDetails(decided),
        ],
        {clickTab: 'claude'},
    );
}

function waitingRow({session}: Of<'claude-waiting'>, services: ActivityServices): ActivityRow {
    const first = label(ellipsize(session.repo, REPO_CHARS), 'frodo-pill-title frodo-pill-summary');
    const step = session.step === '' ? '' : ` · ${ellipsize(stepLabel(session.step), SUMMARY_CHARS)}`;
    const status = `${t.pill.waitingOnYou}${step}`;
    return row(
        [
            circle(icon(frodoIcon(PROVIDER_ICONS[session.provider])), 'frodo-pill-circle-waiting'),
            twoLines(first, label(status, 'frodo-pill-detail frodo-pill-detail-waiting')),
            textButton(
                t.common.open,
                () => {
                    openSession(session.sessionId, services);
                },
                'primary',
            ),
        ],
        {
            hasAction: true,
            clickTab: 'claude',
            activate: () => {
                openSession(session.sessionId, services);
            },
        },
    );
}

function meetingRow({title, startsAt, url}: Of<'meeting'>, services: ActivityServices): ActivityRow {
    const until = label('', 'frodo-pill-detail frodo-pill-detail-meeting');
    const platform = meetingPlatform(url);
    const join =
        url === null
            ? textButton(
                  t.common.open,
                  () => {
                      services.actions.openTab('calendar');
                  },
                  'primary',
              )
            : textButton(
                  t.pill.join,
                  () => {
                      Gio.AppInfo.launch_default_for_uri(url, null);
                  },
                  'primary',
              );
    return row(
        [
            circle(icon(frodoIcon('calendar')), 'frodo-pill-circle-meeting'),
            twoLines(label(ellipsize(title, TITLE_CHARS), 'frodo-pill-title'), until),
            join,
        ],
        {
            hasAction: true,
            clickTab: 'calendar',
            tick: {
                seconds: MINUTE_TICK_SECONDS,
                update: () => {
                    const remaining = formatUntil(startsAt, Date.now());
                    until.text = platform === null ? remaining : `${remaining} · ${platform}`;
                },
            },
        },
    );
}

function faultRow({fault}: Of<'fault'>): ActivityRow {
    const clock = label('', 'frodo-clock');
    return row(
        [
            new St.Widget({style_class: 'frodo-pill-fault-dot', y_align: Clutter.ActorAlign.CENTER}),
            clock,
            label(t.pill.faults[fault], 'frodo-pill-title frodo-pill-fault-text'),
        ],
        {
            clickTab: FAULT_TABS[fault],
            clickTarget: FAULT_TARGETS[fault] ?? null,
            tick: {
                seconds: MINUTE_TICK_SECONDS,
                update: () => {
                    clock.text = formatClock();
                },
            },
        },
    );
}

function notificationRow({item}: Of<'notification'>, services: ActivityServices): ActivityRow {
    const app = item.app === '' ? t.format.now : `${ellipsize(item.app, APP_CHARS)} · ${t.format.now}`;
    const body = item.body.replace(/\s+/g, ' ').trim();
    const text = column('frodo-pill-notification-text');
    text.set({x_expand: true, y_align: Clutter.ActorAlign.CENTER});
    text.add_child(label(app, 'frodo-pill-detail'));
    text.add_child(label(item.title, 'frodo-pill-notification-title'));
    if (body !== '') text.add_child(label(body, 'frodo-pill-notification-body'));
    const close = iconButton(
        frodoIcon('close'),
        t.pill.closeNotification,
        () => {
            services.notifications.closeNotification();
        },
        'ghost',
        32,
    );
    close.y_align = Clutter.ActorAlign.START;
    return row([new Avatar(item.gicon ?? frodoIcon('bell')).actor, text, close], {
        clickTab: 'notifications',
        hasAction: true,
        activate: () => {
            item.open();
        },
    });
}

function volumeRow({percent}: Of<'volume'>): ActivityRow {
    const bar = new SegmentBar('frodo-pill-volume');
    const glyph = icon(Gio.ThemedIcon.new(`audio-volume-${volumeLevel(percent)}-symbolic`));
    const value = label('', 'frodo-pill-percent');
    let level = volumeLevel(percent);
    const apply = (next: number): void => {
        bar.segments = [{fraction: clamp(next / 100, 0, 1), styleClass: ''}];
        value.text = `${next}%`;
        const nextLevel = volumeLevel(next);
        if (nextLevel === level) return;
        level = nextLevel;
        glyph.gicon = Gio.ThemedIcon.new(`audio-volume-${level}-symbolic`);
    };
    apply(percent);
    return row([glyph, bar.actor, value], {
        refresh: activity => {
            if (activity.kind === 'volume') apply(activity.percent);
        },
    });
}

function workingRow({session}: Of<'claude-working'>): ActivityRow {
    const span = label('', 'frodo-pill-span');
    const children = [
        circle(
            icon(frodoIcon(PROVIDER_ICONS[session.provider]), `frodo-pill-icon-${session.provider}`),
            `frodo-pill-circle-${session.provider}`,
        ),
        label(ellipsize(session.repo, REPO_CHARS), 'frodo-pill-title'),
    ];
    if (session.step !== '') children.push(label(ellipsize(stepLabel(session.step), STEP_CHARS), 'frodo-pill-detail'));
    children.push(span);
    return row(children, {
        clickTab: 'claude',
        tick: {
            seconds: MINUTE_TICK_SECONDS,
            update: () => {
                span.text = formatSpan(secondsSince(session.since, Date.now()));
            },
        },
    });
}

function equalizer(): St.BoxLayout {
    const bars = new St.BoxLayout({style_class: 'frodo-pill-eq', y_align: Clutter.ActorAlign.CENTER});
    for (let index = 0; index < EQUALIZER_BARS; index++)
        bars.add_child(
            new St.Widget({style_class: `frodo-pill-eq-bar frodo-pill-eq-bar-${String(index)}`, y_align: Clutter.ActorAlign.CENTER}),
        );
    return bars;
}

function mediaRow({track, source}: Of<'media'>, services: ActivityServices): ActivityRow {
    const cover =
        track.coverUrl === ''
            ? circle(icon(frodoIcon('music')), 'frodo-pill-circle-music')
            : new St.Widget({
                  style_class: 'frodo-pill-cover',
                  style: `background-image: url(${JSON.stringify(track.coverUrl)});`,
                  y_align: Clutter.ActorAlign.CENTER,
              });
    const byline = [ellipsize(track.artist, ARTIST_CHARS), ellipsize(track.app, APP_CHARS)].filter(part => part !== '').join(' · ');
    return row(
        [
            cover,
            twoLines(label(ellipsize(track.title, TRACK_CHARS), 'frodo-pill-title'), label(byline, 'frodo-pill-detail')),
            equalizer(),
            styled(
                iconButton(
                    frodoIcon('pause'),
                    t.common.pause,
                    () => {
                        if (source === 'spotify') void services.spotify.pause();
                        else services.media.playPause();
                    },
                    'control',
                    36,
                ),
                'frodo-pill-pause',
            ),
        ],
        {hasAction: true},
    );
}

function githubRow({pr, more}: Of<'github'>, services: ActivityServices): ActivityRow {
    const files = t.github.filesChanged(pr.files);
    const extra = more > 0 ? ` · ${t.pill.morePrs(more)}` : '';
    const branch = ellipsize(`${pr.head} → ${pr.base}`, BRANCH_CHARS);
    const open = textButton(
        t.pill.view,
        () => {
            services.github.focus(pr.key);
            services.actions.openTab('github');
        },
        'primary',
    );
    return row(
        [
            circle(icon(frodoIcon(`pr-${pr.kind}`), `frodo-pill-github-icon frodo-github-kind-${pr.kind}`), 'frodo-pill-circle-github'),
            twoLines(
                label(ellipsize(alertTitle(pr), TITLE_CHARS), 'frodo-pill-title'),
                label(`${files} · ${branch}${extra}`, 'frodo-pill-detail'),
            ),
            open,
        ],
        {hasAction: true, clickTab: 'github'},
    );
}

export function buildRow(activity: PillActivity, services: ActivityServices, armed: () => boolean): ActivityRow {
    switch (activity.kind) {
        case 'recording':
            return recordingRow(activity, services);
        case 'claude-permission':
            return permissionRow(activity, services, armed);
        case 'claude-waiting':
            return waitingRow(activity, services);
        case 'decision':
            return decisionRow(activity);
        case 'fault':
            return faultRow(activity);
        case 'meeting':
            return meetingRow(activity, services);
        case 'notification':
            return notificationRow(activity, services);
        case 'github':
            return githubRow(activity, services);
        case 'volume':
            return volumeRow(activity);
        case 'claude-working':
            return workingRow(activity);
        case 'media':
            return mediaRow(activity, services);
    }
}
