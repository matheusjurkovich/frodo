import {registerHooks} from 'node:module';

registerHooks({
    resolve: (specifier, context, next) =>
        next(context.parentURL?.endsWith('.ts') ? specifier.replace(/\.js$/, '.ts') : specifier, context),
});

const i18n = await import('../linux/src/shared/i18n/i18n.ts');
const {formatDate} = await import('../linux/src/shared/format.ts');

const DAY = new Date(2026, 11, 31);

export function appTexts(code) {
    i18n.setLanguage(code);
    const {t} = i18n;
    const quota = (name, percent) => `${name} ${percent}%`;
    const tracks = n => t.spotify.tracks(n, String(n));
    const ago = duration => t.github.ago(duration);
    return {
        date: formatDate(DAY),
        deny: t.pill.deny,
        allowOnce: t.pill.allowOnce,
        allowedOnce: t.pill.allowedOnce,
        denied: t.pill.denied,
        triesAgain: t.pill.assistantTriesAgain('Claude'),
        view: t.pill.view,
        join: t.pill.join,
        waitingOnYou: t.pill.waitingOnYou,
        prConflict: t.github.alerts.conflict('frodo#42'),
        files4: t.github.files(4),
        files9: t.github.files(9),
        files14: t.github.files(14),
        inFiveMinutes: t.format.inMinutes(5),
        pause: t.common.pause,
        play: t.common.play,
        previousTrack: t.common.previousTrack,
        nextTrack: t.common.nextTrack,
        copy: t.common.copy,
        copied: t.common.copied,
        session: t.format.hours(5),
        tabs: {general: t.tabs.general, spotify: t.tabs.spotify, ai: t.tabs.claude, github: t.tabs.github},
        wifi: t.native.wifi,
        powerMode: t.native.powerMode,
        performance: t.native.performance,
        doNotDisturb: t.native.doNotDisturb,
        off: t.general.off,
        volume: t.common.volume,
        microphone: t.common.microphone,
        shortcuts: t.general.shortcuts,
        screenshot: t.general.screenshot,
        recordScreen: t.general.recordScreen,
        muteMicrophone: t.general.muteMicrophone,
        terminal: t.general.terminal,
        files: t.general.files,
        lockScreen: t.general.lockScreen,
        search: t.spotify.search,
        yourPlaylists: t.spotify.yourPlaylists,
        tracks22: tracks(22),
        tracks31: tracks(31),
        tracks48: tracks(48),
        tracks64: tracks(64),
        playingNow: t.spotify.playingNow,
        playingOn: t.spotify.playingOn,
        thisComputer: t.spotify.thisComputer,
        sessions: t.ai.sessions,
        sessionCount: t.ai.sessionCount(2, 1),
        sessionFilters: t.ai.filters,
        working: t.ai.status.working,
        claudeQuotas: `${quota(t.format.hours(5), 38)} · ${quota(t.meters.week, 24)}`,
        codexQuotas: `${quota(t.format.hours(5), 42)} · ${quota(t.meters.week, 18)}`,
        geminiQuotas: `${quota(t.meters.today, 21)} · ${quota(t.meters.minute, 0)}`,
        updatedNow: t.github.updated(t.format.now),
        prFilters: t.github.filters,
        conflict: t.github.kinds.conflict,
        changes: t.github.kinds.changes,
        ciFailed: t.github.kinds.ci,
        ago13min: ago(t.format.minutes(13)),
        ago26min: ago(t.format.minutes(26)),
        ago2h: ago(t.format.hours(2)),
        conflictWithMaster: t.github.conflictWith('master'),
        behindMaster: t.github.behind('master', 3),
        viewConflicts: t.github.actions.conflict,
        mutePr: t.github.mutePr,
    };
}
