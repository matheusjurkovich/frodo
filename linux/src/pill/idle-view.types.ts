import type Clutter from 'gi://Clutter';
import type {ClaudeService} from '../features/claude/claude-service.js';
import type {CodexUsage} from '../features/codex/codex-service.js';
import type {GitHubService} from '../features/github/github-service.js';
import type {MediaService} from '../features/media/media-service.js';
import type {SoloistService} from '../features/spotify/soloist-service.js';
import type {SpotifyService} from '../features/spotify/spotify-service.js';
import type {GeminiUsage} from '../features/gemini/gemini-service.js';
import type {NotificationBridge} from '../features/notifications/notification-bridge-service.js';
import type {FrodoSettings} from '../settings/frodo-settings.js';
import type {SystemState} from '../features/system/system-state-service.js';
import type {Disposables} from '../shared/disposables.js';

export interface IdleViewDependencies {
    readonly settings: FrodoSettings;
    readonly state: SystemState;
    readonly claude: ClaudeService;
    readonly codex: CodexUsage;
    readonly gemini: GeminiUsage;
    readonly bridge: NotificationBridge;
    readonly github: Pick<GitHubService, 'alertCount' | 'status' | 'on'>;
    readonly media: Pick<MediaService, 'current' | 'on'>;
    readonly spotify: Pick<SpotifyService, 'player' | 'on' | 'watch'>;
    readonly soloist: Pick<SoloistService, 'running' | 'on'>;
}

export interface Segment {
    readonly actor: Clutter.Actor;
    readonly isVisible: () => boolean;
    readonly update: () => void;
}

export interface SegmentContext extends IdleViewDependencies {
    readonly built: Disposables;
    readonly refresh: () => void;
    readonly rebuild: () => void;
}
