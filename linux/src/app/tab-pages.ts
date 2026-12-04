import type {TabId} from '../settings/schema-values.types.js';
import type {Component} from '../shared/ui/lifecycle.types.js';
import {CalendarPage} from '../tabs/calendar/calendar-page.js';
import {ClaudePage} from '../tabs/claude/claude-page.js';
import {GeneralPage} from '../tabs/general/general-page.js';
import {GitHubPage} from '../tabs/github/github-page.js';
import {MixerPage} from '../tabs/mixer/mixer-page.js';
import {NotificationsPage} from '../tabs/notifications/notifications-page.js';
import {PerformancePage} from '../tabs/performance/performance-page.js';
import {SpotifyPage} from '../tabs/spotify/spotify-page.js';
import {WorkspacesPage} from '../tabs/workspaces/workspaces-page.js';
import type {TabPagesDependencies} from './tab-pages.types.js';

export function createTabPages({
    island,
    actions,
    claude,
    transcripts,
    sessions,
    codex,
    gemini,
    settings,
    bridge,
    media,
    workspaces,
    performance,
    mixer,
    github,
    spotify,
    spotifyd,
    webplayer,
    wifi,
    background,
    calendar,
}: TabPagesDependencies): ReadonlyMap<TabId, Component> {
    return new Map<TabId, Component>([
        ['general', new GeneralPage({island, settings, media, mixer, wifi, background, scrollToTop: actions.scrollToTop})],
        [
            'calendar',
            new CalendarPage(island, calendar, () => {
                actions.openSettings('agenda');
            }),
        ],
        ['workspaces', new WorkspacesPage(workspaces, island)],
        [
            'claude',
            new ClaudePage({
                claude,
                transcripts,
                sessions,
                codex,
                gemini,
                settings,
                island,
                actions: {
                    openSettings: () => {
                        actions.openSettings('ai');
                    },
                    close: () => {
                        island.close();
                    },
                },
            }),
        ],
        [
            'spotify',
            new SpotifyPage({
                spotify,
                spotifyd,
                webplayer,
                settings,
                island,
                actions: {
                    openSettings: () => {
                        actions.openSettings('spotify');
                    },
                },
            }),
        ],
        ['notifications', new NotificationsPage(bridge, island)],
        ['performance', new PerformancePage(performance, island)],
        ['mixer', new MixerPage(mixer, island)],
        [
            'github',
            new GitHubPage({
                github,
                settings,
                island,
                actions: {
                    openSettings: () => {
                        actions.openSettings('github');
                    },
                },
            }),
        ],
    ]);
}
