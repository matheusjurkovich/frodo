import type Gio from 'gi://Gio';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {ClaudeService} from '../features/claude/claude-service.js';
import {ClaudeSessions} from '../features/claude/claude-sessions-service.js';
import {DoneAlert} from '../features/claude/done-alert-service.js';
import {ClaudeTranscripts} from '../features/claude/claude-transcripts-service.js';
import {CodexUsage} from '../features/codex/codex-service.js';
import {GeminiUsage} from '../features/gemini/gemini-service.js';
import {GitHubClient} from '../features/github/github-client.js';
import {GitHubService} from '../features/github/github-service.js';
import {launchSpotifyApp, localDeviceNames, SpotifyClient} from '../features/spotify/spotify-client.js';
import {SpotifyService} from '../features/spotify/spotify-service.js';
import {SpotifydClient} from '../features/spotify/spotifyd-client.js';
import {SpotifydService} from '../features/spotify/spotifyd-service.js';
import {WebPlayerClient} from '../features/spotify/webplayer-client.js';
import {WebPlayerService} from '../features/spotify/webplayer-service.js';
import {MediaService} from '../features/media/media-service.js';
import {CalendarAccounts} from '../features/meetings/calendar-accounts-service.js';
import {UpcomingMeeting} from '../features/meetings/meetings-service.js';
import {NotificationBridge} from '../features/notifications/notification-bridge-service.js';
import {BatteryAlert} from '../features/system/battery-alert-service.js';
import {BackgroundApps} from '../features/system/background-apps-service.js';
import {MemoryAlert} from '../features/system/memory-alert-service.js';
import {Mixer} from '../features/system/mixer-service.js';
import {PerformanceMonitor} from '../features/system/performance-service.js';
import {Recording} from '../features/system/recording-service.js';
import {SystemState} from '../features/system/system-state-service.js';
import {VolumeWatch} from '../features/system/volume-service.js';
import {WifiFailure} from '../features/system/wifi-failure-service.js';
import {Workspaces} from '../features/workspaces/workspaces-service.js';
import {ActivityFeed} from '../pill/activity-feed.js';
import {FrodoSettings} from '../settings/frodo-settings.js';
import type {Disposables} from '../shared/disposables.js';
import {ProviderNotifier} from '../shared/ui/provider-notifier.js';
import {GitHubNotifier} from './github-notifier.js';
import {QuotaAlerts} from './quota-alerts.js';
import type {FrodoServices} from './services.types.js';

export function createServices(gsettings: Gio.Settings, disposables: Disposables): FrodoServices {
    const settings = new FrodoSettings(gsettings);
    const state = disposables.own(new SystemState());
    const claude = disposables.own(new ClaudeService(settings));
    const transcripts = disposables.own(new ClaudeTranscripts(settings));
    const sessions = disposables.own(
        new ClaudeSessions({
            settings,
            activate: window => {
                Main.activateWindow(window);
            },
        }),
    );
    const codex = disposables.own(new CodexUsage(settings));
    const gemini = disposables.own(new GeminiUsage(settings));
    const media = disposables.own(new MediaService());
    const workspaces = disposables.own(new Workspaces());
    const bridge = disposables.own(new NotificationBridge());
    const recording = disposables.own(new Recording());
    const volume = disposables.own(new VolumeWatch());
    const mixer = disposables.own(new Mixer());
    const meetings = disposables.own(new UpcomingMeeting(settings));
    const performance = disposables.own(new PerformanceMonitor());
    const calendar = disposables.own(new CalendarAccounts());
    const wifi = disposables.own(new WifiFailure());
    const background = disposables.own(new BackgroundApps());
    const github = disposables.own(new GitHubService({settings, backend: new GitHubClient()}));
    const spotifyd = disposables.own(new SpotifydService({settings, host: new SpotifydClient()}));
    const token: {source: () => Promise<string | null>; missing: (required: readonly string[]) => string[]} = {
        source: () => Promise.resolve(null),
        missing: () => [],
    };
    const webplayer = disposables.own(
        new WebPlayerService({
            settings,
            host: new WebPlayerClient(),
            token: () => token.source(),
            missingScopes: required => token.missing(required),
        }),
    );
    const spotify = disposables.own(
        new SpotifyService({
            settings,
            backend: new SpotifyClient(),
            launchApp: launchSpotifyApp,
            localPlayers: {spotifyd, browser: webplayer},
            localNames: localDeviceNames(),
        }),
    );
    token.source = () => spotify.token();
    token.missing = required => spotify.missingScopes(required);
    disposables.add(
        spotify.on('changed', () => {
            if (spotify.status !== 'signed-out' && spotify.status !== 'no-client-id') return;
            void spotifyd.stop();
            void webplayer.stop();
        }),
    );
    let refused = false;
    disposables.add(
        spotifyd.on('changed', () => {
            const now = spotifyd.status === 'refused';
            if (now && !refused) void spotify.playLocal();
            refused = now;
        }),
    );
    disposables.own(new MemoryAlert(state));
    disposables.own(new BatteryAlert(state));
    const notifier = disposables.own(new ProviderNotifier());
    disposables.own(new DoneAlert(settings, sessions, notifier));
    disposables.own(new QuotaAlerts({settings, claude, codex, gemini, notifier}));
    disposables.own(new GitHubNotifier({settings, github}));
    const feed = disposables.own(
        new ActivityFeed({recording, sessions, meetings, bridge, volume, media, github, settings, faults: {wifi, calendar}}),
    );
    return {
        settings,
        state,
        claude,
        transcripts,
        sessions,
        codex,
        gemini,
        media,
        workspaces,
        bridge,
        recording,
        volume,
        mixer,
        meetings,
        performance,
        github,
        spotify,
        spotifyd,
        webplayer,
        wifi,
        background,
        calendar,
        feed,
    };
}
