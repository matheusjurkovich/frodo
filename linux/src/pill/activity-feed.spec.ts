import type {DecidedRequest, PendingRequest, SessionState, SessionStatus} from '../features/claude/claude-sessions.types.js';
import type {GitHubServiceEvents, GitHubStatus} from '../features/github/github-service.types.js';
import type {ClassifiedPr, PrKind} from '../features/github/github.types.js';
import type {MediaTrack} from '../features/media/media-service.types.js';
import type {PlayerState} from '../features/spotify/spotify.types.js';
import type {NotificationBridgeEvents} from '../features/notifications/notification-bridge-service.types.js';
import {ActivityFeed} from './activity-feed.js';
import type {FeedSources} from './activity-feed.types.js';
import {Emitter} from '../shared/emitter.js';
import type {FrodoSettings} from '../settings/frodo-settings.js';
import {createSettings, fakeTimers} from '../../tests/fixtures.js';
import type {FakeTimers} from '../../tests/fixtures.js';

class FakeRecording extends Emitter<{changed: []}> {
    startedAt: number | null = null;

    set(startedAt: number | null): void {
        this.startedAt = startedAt;
        this.emit('changed');
    }
}

class FakeSessions extends Emitter<{changed: []; decided: [DecidedRequest]}> {
    sessions: readonly SessionState[] = [];
    pending: readonly PendingRequest[] = [];
    missing = false;

    hookMissing(): boolean {
        return this.missing;
    }

    decide(decided: DecidedRequest): void {
        this.emit('decided', decided);
    }

    set(sessions: readonly SessionState[], pending: readonly PendingRequest[] = []): void {
        this.sessions = sessions;
        this.pending = pending;
        this.emit('changed');
    }
}

class FakeMeetings extends Emitter<{changed: []}> {
    next: {title: string; startsAt: number} | null = null;

    set(next: {title: string; startsAt: number} | null): void {
        this.next = next;
        this.emit('changed');
    }
}

class FakeBridge extends Emitter<NotificationBridgeEvents> {
    push(title: string): void {
        this.emit('intercepted', {gicon: null, app: 'app', title, body: '', open: () => undefined});
    }
}

class FakeGitHub extends Emitter<GitHubServiceEvents> {
    status: GitHubStatus = 'ok';

    setStatus(status: GitHubStatus): void {
        this.status = status;
        this.emit('changed');
    }

    push(prs: readonly ClassifiedPr[]): void {
        this.emit('alert', prs);
    }
}

function pr(key: string, kind: PrKind): ClassifiedPr {
    return {
        key,
        repo: 'dono/frodo',
        number: 42,
        title: 't',
        url: '',
        head: 'feat/x',
        base: 'master',
        author: 'eu',
        additions: 0,
        deletions: 0,
        files: 3,
        comments: 0,
        updatedAt: 0,
        mergeable: 'MERGEABLE',
        reviewDecision: null,
        changesBy: null,
        approvedBy: null,
        rollup: null,
        checks: [],
        behindBy: null,
        reviewRequested: false,
        kind,
    };
}

class FakeVolume extends Emitter<{changed: [number]}> {
    set(percent: number): void {
        this.emit('changed', percent);
    }
}

class FakeMedia extends Emitter<{changed: []}> {
    current: MediaTrack | null = null;

    set(current: MediaTrack | null): void {
        this.current = current;
        this.emit('changed');
    }
}

class FakeSpotify extends Emitter<{changed: []}> {
    player: PlayerState | null = null;
    watchers = 0;

    watch(): () => void {
        this.watchers++;
        return () => {
            this.watchers--;
        };
    }

    set(player: PlayerState | null): void {
        this.player = player;
        this.emit('changed');
    }
}

class FakeSoloist extends Emitter<{changed: []}> {
    running = false;

    set(running: boolean): void {
        this.running = running;
        this.emit('changed');
    }
}

function frodoPlaying(title: string): PlayerState {
    return {
        device: null,
        playing: true,
        shuffle: false,
        repeat: 'off',
        progressMs: 0,
        item: {kind: 'track', id: 't', uri: 'spotify:track:t', title, subtitle: '', durationMs: null, imageUrl: null},
        contextUri: null,
    };
}

function session(id: string, status: SessionStatus, step = '', tool: string | null = null): SessionState {
    return {
        provider: 'claude',
        sessionId: id,
        cwd: '/r',
        repo: 'r',
        status,
        tool,
        step,
        pid: null,
        since: Date.now(),
        updatedAt: Date.now(),
    };
}

function request(sessionId: string, name: string, since: number): PendingRequest {
    return {key: `${sessionId}.${name}`, sessionId, request: name, pid: 1, tool: 'Bash', summary: 'Bash', since};
}

function track(playing: boolean, title = 't'): MediaTrack {
    return {title, artist: 'a', album: '', coverUrl: '', lengthUs: null, app: 'p', playing, canPrevious: false, canNext: false};
}

describe('ActivityFeed', () => {
    let timers: FakeTimers;
    let recording: FakeRecording;
    let sessions: FakeSessions;
    let meetings: FakeMeetings;
    let bridge: FakeBridge;
    let volume: FakeVolume;
    let media: FakeMedia;
    let spotify: FakeSpotify;
    let soloist: FakeSoloist;
    let github: FakeGitHub;
    let settings: FrodoSettings;
    let now: number;
    let feed: ActivityFeed;
    let changes: number;

    function workingStep(): string | null {
        const {current} = feed;
        return current?.kind === 'claude-working' ? current.session.step : null;
    }

    function workingSession(): string | null {
        const {current} = feed;
        return current?.kind === 'claude-working' ? current.session.sessionId : null;
    }

    function notificationTitle(): string | null {
        const {current} = feed;
        return current?.kind === 'notification' ? current.item.title : null;
    }

    beforeEach(() => {
        timers = fakeTimers();
        recording = new FakeRecording();
        sessions = new FakeSessions();
        meetings = new FakeMeetings();
        bridge = new FakeBridge();
        volume = new FakeVolume();
        media = new FakeMedia();
        spotify = new FakeSpotify();
        soloist = new FakeSoloist();
        github = new FakeGitHub();
        settings = createSettings();
        now = 1_000_000;
        spyOn(Date, 'now').and.callFake(() => now);
        const sources: FeedSources = {
            recording,
            sessions,
            meetings,
            bridge,
            volume,
            media,
            spotify,
            soloist,
            github,
            settings,
            faults: {wifi: null, calendar: null},
        };
        feed = new ActivityFeed(sources);
        changes = 0;
        feed.on('changed', () => {
            changes++;
        });
    });

    afterEach(() => {
        feed.destroy();
    });

    it('a fila traz o que espera e deixa de fora o já visto', () => {
        recording.set(now);
        meetings.set({title: 'x', startsAt: now + 1000});
        expect(feed.queue.map(a => a.kind)).toEqual(['meeting']);
        timers.fire(5000);
        expect(feed.queue).toEqual([]);
    });

    it('emite changed quando só a fila muda', () => {
        recording.set(now);
        changes = 0;
        meetings.set({title: 'x', startsAt: now + 1000});
        expect(changes).toBe(1);
    });

    it('emite changed quando um item da fila é trocado por outro do mesmo tipo', () => {
        recording.set(now);
        meetings.set({title: 'x', startsAt: now + 1000});
        const before = changes;
        meetings.set({title: 'y', startsAt: now + 1000});
        expect(changes).toBe(before + 1);
    });

    it('alerta do GitHub aparece na pílula e some depois do aviso', () => {
        github.push([pr('dono/frodo#42', 'conflict')]);
        const {current} = feed;
        expect(current?.kind === 'github' ? [current.pr.key, current.more] : null).toEqual(['dono/frodo#42', 0]);
        timers.fire(5000);
        expect(feed.current).toBeNull();
    });

    it('vários PRs no mesmo alerta mostram o primeiro e quantos mais', () => {
        github.push([pr('dono/frodo#42', 'conflict'), pr('dono/frodo#7', 'ci')]);
        const {current} = feed;
        expect(current?.kind === 'github' ? [current.pr.key, current.more] : null).toEqual(['dono/frodo#42', 1]);
    });

    it('com a pílula do GitHub desligada o alerta não aparece', () => {
        settings.githubPill = false;
        github.push([pr('dono/frodo#42', 'conflict')]);
        expect(feed.current).toBeNull();
    });

    it('sem fontes ativas fica no repouso', () => {
        expect(feed.current).toBeNull();
    });

    it('gravação vence o resto e devolve a vez ao parar', () => {
        media.set(track(true));
        recording.set(1000);
        expect(feed.current).toEqual({kind: 'recording', startedAt: 1000});
        recording.set(null);
        expect(feed.current?.kind).toBe('media');
        expect(changes).toBe(3);
    });

    it('sessões entram pelo status e ignoram as concluídas', () => {
        sessions.set([session('a', 'done'), session('b', 'working', 'Bash ls', 'Bash')]);
        expect(feed.current?.kind).toBe('claude-working');
        sessions.set([session('a', 'done'), session('b', 'working', 'Bash ls', 'Bash'), session('c', 'waiting')]);
        expect(feed.current?.kind).toBe('claude-waiting');
        sessions.set([session('a', 'done')]);
        expect(feed.current).toBeNull();
    });

    it('pedido pendente vira pedido de permissão com botões', () => {
        sessions.set([session('a', 'waiting')], [request('a', 'r1', 10)]);
        const current = feed.current;
        expect(current?.kind).toBe('claude-permission');
        expect(current?.kind === 'claude-permission' ? current.request.key : null).toBe('a.r1');
    });

    it('com vários pedidos vence o mais antigo', () => {
        sessions.set([session('a', 'waiting'), session('b', 'waiting')], [request('a', 'r1', 20), request('b', 'r2', 10)]);
        const current = feed.current;
        expect(current?.kind === 'claude-permission' ? current.request.key : null).toBe('b.r2');
    });

    it('sessão esperando sem pedido continua só com Abrir', () => {
        sessions.set([session('a', 'waiting')]);
        expect(feed.current?.kind).toBe('claude-waiting');
    });

    it('pedido de sessão desconhecida é ignorado', () => {
        sessions.set([], [request('x', 'r1', 10)]);
        expect(feed.current).toBeNull();
    });

    it('só emite quando o conteúdo muda', () => {
        settings.pillAiActivity = 'always';
        sessions.set([session('a', 'working', 'Bash ls', 'Bash')]);
        sessions.set([session('a', 'working', 'Bash ls', 'Bash')]);
        expect(changes).toBe(1);
        sessions.set([session('a', 'working', 'Edit x', 'Edit')]);
        expect(changes).toBe(2);
    });

    it('Claude trabalhando aparece 3 s a cada passo novo e some', () => {
        sessions.set([session('a', 'working', 'Bash ls', 'Bash')]);
        expect(feed.current?.kind).toBe('claude-working');
        expect(timers.onceMs()).toEqual([3000]);
        timers.fire(3000);
        expect(feed.current).toBeNull();
        sessions.set([session('a', 'working', 'Bash ls', 'Bash')]);
        expect(feed.current).toBeNull();
        now += 10000;
        sessions.set([session('a', 'working', 'Edit x', 'Edit')]);
        expect(feed.current?.kind).toBe('claude-working');
        expect(timers.onceMs()).toEqual([3000, 3000]);
    });

    it('no modo ao mudar, passos dentro de 10 s não aparecem', () => {
        sessions.set([session('a', 'working', 'Edit a.ts', 'Edit')]);
        timers.fire(3000);
        now += 5000;
        sessions.set([session('a', 'working', 'Edit b.ts', 'Edit')]);
        expect(feed.current).toBeNull();
        now += 6000;
        sessions.set([session('a', 'working', 'Edit b.ts', 'Edit')]);
        expect(feed.current).toBeNull();
        sessions.set([session('a', 'working', 'Edit c.ts', 'Edit')]);
        expect(workingStep()).toBe('Edit c.ts');
    });

    it('abrir a ilha durante um passo não esconde os passos seguintes da sessão', () => {
        sessions.set([session('a', 'working', 'Bash git push', 'Bash')]);
        expect(workingStep()).toBe('Bash git push');
        feed.cancelTransient();
        expect(feed.current).toBeNull();
        now += 11_000;
        sessions.set([session('a', 'working', 'Bash npm run build', 'Bash')]);
        expect(workingStep()).toBe('Bash npm run build');
    });

    it('pedido de permissão no meio de um passo não traz o passo antigo de volta', () => {
        sessions.set([session('a', 'working', 'Bash antigo', 'Bash')]);
        expect(workingStep()).toBe('Bash antigo');
        sessions.set([session('a', 'waiting')], [request('a', 'r1', 10)]);
        expect(feed.current?.kind).toBe('claude-permission');
        now += 11_000;
        sessions.set([session('a', 'working', 'Edit novo', 'Edit')]);
        expect(workingStep()).toBe('Edit novo');
    });

    it('passo de outra sessão substitui o que está na pílula e o anterior não volta', () => {
        const first = session('s1', 'working', 'Edit a.ts', 'Edit');
        sessions.set([first]);
        now += 1000;
        sessions.set([first, session('s2', 'working', 'Edit b.ts', 'Edit')]);
        expect(workingSession()).toBe('s2');
        timers.fire(3000);
        expect(feed.current).toBeNull();
    });

    it('no modo sempre a sessão fica enquanto trabalha e acompanha o passo', () => {
        settings.pillAiActivity = 'always';
        sessions.set([session('a', 'working', 'Edit a.ts', 'Edit')]);
        expect(timers.onceMs()).toEqual([]);
        sessions.set([session('a', 'working', 'Edit b.ts', 'Edit')]);
        expect(workingStep()).toBe('Edit b.ts');
    });

    it('no modo sempre mostra a sessão com evento mais recente', () => {
        settings.pillAiActivity = 'always';
        const old = session('s1', 'working', 'Edit a.ts', 'Edit');
        now += 1000;
        sessions.set([old, session('s2', 'working', 'Edit b.ts', 'Edit')]);
        expect(workingSession()).toBe('s2');
    });

    it('no modo sempre cancelTransient não esconde a sessão', () => {
        settings.pillAiActivity = 'always';
        sessions.set([session('a', 'working', 'Edit a.ts', 'Edit')]);
        feed.cancelTransient();
        expect(workingStep()).toBe('Edit a.ts');
    });

    it('no modo sempre a sessão que já trabalhava ao ligar aparece', () => {
        settings.pillAiActivity = 'always';
        sessions.set([session('a', 'working', 'Bash ls', 'Bash')]);
        const later = new ActivityFeed({
            recording,
            sessions,
            meetings,
            bridge,
            volume,
            media,
            spotify,
            soloist,
            github,
            settings,
            faults: {wifi: null, calendar: null},
        });
        expect(later.current?.kind).toBe('claude-working');
        later.destroy();
    });

    it('no modo nunca a IA trabalhando não aparece, mas o pedido de permissão sim', () => {
        settings.pillAiActivity = 'never';
        sessions.set([session('a', 'working', 'Edit a.ts', 'Edit')]);
        expect(feed.current).toBeNull();
        sessions.set([session('a', 'waiting')], [request('a', 'r1', 10)]);
        expect(feed.current?.kind).toBe('claude-permission');
    });

    it('trocar de sempre para ao mudar reavalia na hora', () => {
        settings.pillAiActivity = 'always';
        sessions.set([session('a', 'working', 'Edit a.ts', 'Edit')]);
        expect(timers.onceMs()).toEqual([]);
        settings.pillAiActivity = 'change';
        expect(workingStep()).toBe('Edit a.ts');
        expect(timers.onceMs()).toEqual([3000]);
    });

    it('no modo ao mudar, o primeiro passo de uma rajada fica 3 s inteiros', () => {
        sessions.set([session('a', 'working', 'Read a.ts', 'Read')]);
        now += 200;
        sessions.set([session('a', 'working', 'Read b.ts', 'Read')]);
        expect(workingStep()).toBe('Read a.ts');
        timers.fire(3000);
        expect(feed.current).toBeNull();
    });

    it('trocar para nunca tira a IA da pílula na hora', () => {
        settings.pillAiActivity = 'always';
        sessions.set([session('a', 'working', 'Edit a.ts', 'Edit')]);
        const before = changes;
        settings.pillAiActivity = 'never';
        expect(feed.current).toBeNull();
        expect(changes).toBe(before + 1);
    });

    it('trocar de sempre para ao mudar com o passo recusado não deixa a pílula presa', () => {
        sessions.set([session('a', 'working', 'Edit a.ts', 'Edit')]);
        timers.fire(3000);
        settings.pillAiActivity = 'always';
        now += 1000;
        sessions.set([session('a', 'working', 'Edit b.ts', 'Edit')]);
        expect(workingStep()).toBe('Edit b.ts');
        const before = changes;
        settings.pillAiActivity = 'change';
        expect(feed.current).toBeNull();
        expect(changes).toBe(before + 1);
    });

    it('sessão encerrada some da pílula', () => {
        sessions.set([session('a', 'working', 'Edit a.ts', 'Edit')]);
        sessions.set([]);
        expect(feed.current).toBeNull();
    });

    it('Claude pensando, sem ferramenta, não aparece', () => {
        sessions.set([session('a', 'working', 'Pensando')]);
        expect(feed.current).toBeNull();
        expect(timers.armed.size).toBe(0);
    });

    it('sessão que já trabalhava ao ligar não pisca', () => {
        sessions.set([session('a', 'working', 'Bash ls', 'Bash')]);
        const later = new ActivityFeed({
            recording,
            sessions,
            meetings,
            bridge,
            volume,
            media,
            spotify,
            soloist,
            github,
            settings,
            faults: {wifi: null, calendar: null},
        });
        expect(later.current).toBeNull();
        later.destroy();
    });

    it('mídia só entra tocando', () => {
        media.set(track(false));
        expect(feed.current).toBeNull();
        media.set(track(true));
        expect(feed.current?.kind).toBe('media');
    });

    it('o player do frodo tocando vira atividade de música com o Spotify como fonte', () => {
        soloist.set(true);
        spotify.set(frodoPlaying("Tears Don't Fall"));
        const current = feed.current;
        expect(current?.kind === 'media' ? [current.track.title, current.source] : null).toEqual(["Tears Don't Fall", 'spotify']);
    });

    it('olha o Spotify só enquanto o player do frodo está ligado', () => {
        expect(spotify.watchers).toBe(0);
        soloist.set(true);
        expect(spotify.watchers).toBe(1);
        soloist.set(false);
        expect(spotify.watchers).toBe(0);
    });

    it('mídia aparece 5 s ao começar a tocar e some', () => {
        media.set(track(true));
        expect(timers.onceMs()).toEqual([5000]);
        timers.fire(5000);
        expect(feed.current).toBeNull();
        media.set(track(true));
        expect(feed.current).toBeNull();
        expect(timers.armed.size).toBe(0);
    });

    it('mídia volta a aparecer ao retomar ou trocar de faixa', () => {
        media.set(track(true));
        timers.fire(5000);
        media.set(track(false));
        media.set(track(true));
        expect(feed.current?.kind).toBe('media');
        timers.fire(5000);
        media.set(track(true, 'outra'));
        expect(feed.current?.kind).toBe('media');
    });

    it('mídia que já tocava ao ligar não aparece', () => {
        media.set(track(true));
        const later = new ActivityFeed({
            recording,
            sessions,
            meetings,
            bridge,
            volume,
            media,
            spotify,
            soloist,
            github,
            settings,
            faults: {wifi: null, calendar: null},
        });
        expect(later.current).toBeNull();
        later.destroy();
    });

    it('notificação vence a reunião e a gravação', () => {
        meetings.set({title: 'Daily', startsAt: 5000});
        recording.set(1000);
        bridge.push('Oi');
        expect(notificationTitle()).toBe('Oi');
        timers.fire(5000);
        expect(feed.current).toEqual({kind: 'recording', startedAt: 1000});
    });

    it('a fila de notificações avança de 5 s em 5 s e recomeça depois de esvaziar', () => {
        bridge.push('a');
        expect(timers.onceMs()).toEqual([5000]);
        bridge.push('b');
        expect(timers.onceMs()).toEqual([5000]);
        expect(notificationTitle()).toBe('a');
        timers.fire(5000);
        expect(notificationTitle()).toBe('b');
        expect(timers.onceMs()).toEqual([5000, 5000]);
        timers.fire(5000);
        expect(feed.current).toBeNull();
        expect(timers.armed.size).toBe(0);
        bridge.push('c');
        expect(notificationTitle()).toBe('c');
        expect(timers.onceMs()).toEqual([5000, 5000, 5000]);
        expect(changes).toBe(4);
    });

    it('fechar a notificação tira ela da pílula e traz a próxima da fila', () => {
        bridge.push('a');
        bridge.push('b');
        feed.closeNotification();
        expect(notificationTitle()).toBe('b');
        expect(timers.onceMs()).toEqual([5000, 5000]);
        feed.closeNotification();
        expect(feed.current).toBeNull();
        expect(timers.armed.size).toBe(0);
    });

    it('o volume some em 1,5 s e rearma a cada mudança', () => {
        volume.set(40);
        volume.set(55);
        expect(timers.onceMs()).toEqual([1500, 1500]);
        timers.fire(1500);
        expect(feed.current).toBeNull();
        volume.set(55);
        expect(feed.current).toEqual({kind: 'volume', percent: 55});
        expect(timers.onceMs()).toEqual([1500, 1500, 1500]);
    });

    it('notificação e volume têm relógios independentes', () => {
        bridge.push('a');
        volume.set(40);
        expect(timers.onceMs()).toEqual([5000, 1500]);
        expect(feed.current?.kind).toBe('notification');
        timers.fire(5000);
        expect(feed.current).toEqual({kind: 'volume', percent: 40});
        timers.fire(1500);
        expect(feed.current).toBeNull();
    });

    it('cancelTransient para os relógios e descarta a fila', () => {
        bridge.push('a');
        bridge.push('b');
        volume.set(40);
        media.set(track(true));
        expect(feed.current?.kind).toBe('notification');
        feed.cancelTransient();
        expect(feed.current).toBeNull();
        expect(timers.armed.size).toBe(0);
        bridge.push('c');
        expect(notificationTitle()).toBe('c');
        timers.fire(5000);
        expect(feed.current).toBeNull();
    });

    it('volume mostra a porcentagem e acompanha o deslize', () => {
        volume.set(40);
        volume.set(40);
        volume.set(55);
        expect(feed.current).toEqual({kind: 'volume', percent: 55});
        expect(changes).toBe(2);
    });

    it('destroy para os relógios armados', () => {
        bridge.push('a');
        volume.set(40);
        expect(timers.armed.size).toBe(2);
        feed.destroy();
        expect(timers.armed.size).toBe(0);
    });

    it('destroy desfaz as assinaturas de todas as fontes', () => {
        feed.destroy();
        recording.set(1);
        sessions.set([session('a', 'working')]);
        meetings.set({title: 'Daily', startsAt: 5000});
        media.set(track(true));
        bridge.push('b');
        volume.set(10);
        expect(feed.current).toBeNull();
        expect(timers.onceMs()).toEqual([]);
        expect(changes).toBe(0);
    });

    it('gravação aparece por 5 s e some até começar outra', () => {
        recording.set(1000);
        expect(timers.onceMs()).toEqual([5000]);
        timers.fire(5000);
        expect(feed.current).toBeNull();
        recording.set(null);
        recording.set(2000);
        expect(feed.current).toEqual({kind: 'recording', startedAt: 2000});
    });

    it('reunião aparece por 5 s e não volta', () => {
        meetings.set({title: 'Daily', startsAt: 5000});
        timers.fire(5000);
        expect(feed.current).toBeNull();
        meetings.set({title: 'Daily', startsAt: 5000});
        expect(feed.current).toBeNull();
    });

    it('sessão esperando aparece por 5 s e não volta enquanto espera', () => {
        sessions.set([session('a', 'waiting')]);
        expect(feed.current?.kind).toBe('claude-waiting');
        timers.fire(5000);
        expect(feed.current).toBeNull();
        sessions.set([session('a', 'waiting')]);
        expect(feed.current).toBeNull();
    });

    it('volume passa por cima sem entrar na fila de quem espera a vez', () => {
        recording.set(1000);
        bridge.push('Oi');
        volume.set(40);
        expect(feed.current?.kind).toBe('notification');
        expect(feed.queue.map(a => a.kind)).toEqual(['recording']);
    });

    it('pedido de permissão não arma o tempo de 5 s e fica até ser decidido', () => {
        sessions.set([session('a', 'waiting')], [request('a', 'r1', 10)]);
        expect(feed.current?.kind).toBe('claude-permission');
        expect(timers.onceMs()).not.toContain(5000);
        now += 60_000;
        sessions.set([session('a', 'waiting')], [request('a', 'r1', 10)]);
        expect(feed.current?.kind).toBe('claude-permission');
        sessions.set([session('a', 'waiting')]);
        expect(feed.current?.kind).toBe('claude-waiting');
    });

    it('abrir a ilha não dá como visto o pedido de permissão', () => {
        sessions.set([session('a', 'waiting')], [request('a', 'r1', 10)]);
        feed.cancelTransient();
        expect(feed.current?.kind).toBe('claude-permission');
    });

    it('atividade interrompida volta com 5 s inteiros', () => {
        recording.set(1000);
        bridge.push('Oi');
        timers.fire(5000);
        expect(feed.current?.kind).toBe('recording');
        expect(timers.onceMs()).toEqual([5000, 5000, 5000]);
    });

    it('abrir a ilha dá como vista a gravação em andamento', () => {
        recording.set(1000);
        feed.cancelTransient();
        expect(feed.current).toBeNull();
        expect(timers.armed.size).toBe(0);
    });

    describe('confirmação da decisão', () => {
        function decided(name: string, decision: 'allow' | 'deny' = 'allow', withSession = true): DecidedRequest {
            return {request: request('a', name, now), session: withSession ? session('a', 'working') : null, decision};
        }

        function decidedKey(): string | null {
            const {current} = feed;
            return current?.kind === 'decision' ? current.decided.request.key : null;
        }

        it('mostra Permitido por 4 s depois de permitir', () => {
            sessions.decide(decided('x'));
            expect(feed.current?.kind).toBe('decision');
            timers.fire(4000);
            expect(feed.current).toBeNull();
        });

        it('decisão nova substitui a anterior', () => {
            sessions.decide(decided('x'));
            sessions.decide(decided('y', 'deny'));
            expect(decidedKey()).toBe('a.y');
            expect([...timers.armed.values()].filter(({ms}) => ms === 4000).length).toBe(1);
        });

        it('pedido esperando passa por cima da confirmação', () => {
            sessions.set([session('b', 'waiting')], [request('b', 'p', now)]);
            sessions.decide(decided('x'));
            expect(feed.current?.kind).toBe('claude-permission');
        });

        it('sessão ainda esperando quando o pedido sai com a decisão mostra a confirmação', () => {
            sessions.set([session('a', 'waiting')], [request('a', 'x', now)]);
            sessions.set([session('a', 'waiting')]);
            sessions.decide(decided('x'));
            expect(decidedKey()).toBe('a.x');
        });

        it('confirmação passa por cima sem entrar na fila de quem espera a vez', () => {
            recording.set(1000);
            bridge.push('Oi');
            sessions.decide(decided('x'));
            expect(feed.current?.kind).toBe('notification');
            expect(feed.queue.map(a => a.kind)).toEqual(['recording']);
        });

        it('decisão sem sessão não quebra', () => {
            sessions.decide(decided('x', 'allow', false));
            expect(feed.current?.kind).toBe('decision');
        });

        it('cancelar o transitório mantém a confirmação até o fim dos 4 s', () => {
            sessions.decide(decided('x'));
            feed.cancelTransient();
            expect(decidedKey()).toBe('a.x');
            timers.fire(4000);
            expect(feed.current).toBeNull();
        });
    });

    it('falha aparece por cima por 5 s e depois descansa', () => {
        media.set(track(true));
        github.setStatus('bad-token');
        expect(feed.current).toEqual({kind: 'fault', fault: 'github', resting: false});
        timers.fire(5000);
        expect(feed.current?.kind).toBe('media');
        media.set(null);
        expect(feed.current).toEqual({kind: 'fault', fault: 'github', resting: true});
        expect([...timers.armed.values()].map(({ms}) => ms)).not.toContain(5000);
    });

    it('reunião que chega depois passa por cima da falha em repouso', () => {
        github.setStatus('bad-token');
        timers.fire(5000);
        expect(feed.current).toEqual({kind: 'fault', fault: 'github', resting: true});
        meetings.set({title: 'x', startsAt: now + 1000});
        expect(feed.current?.kind).toBe('meeting');
    });

    it('falha que começa durante a gravação vem já ativa depois, com timer de 5 s', () => {
        recording.set(now);
        github.setStatus('bad-token');
        expect(feed.current?.kind).toBe('recording');
        recording.set(null);
        expect(feed.current).toEqual({kind: 'fault', fault: 'github', resting: false});
        const armed = [...timers.armed.values()].map(({ms}) => ms);
        expect(armed).toContain(5000);
        timers.fire(5000);
        expect(feed.current).toEqual({kind: 'fault', fault: 'github', resting: true});
    });

    it('falha some quando a condição acaba', () => {
        github.setStatus('bad-token');
        timers.fire(5000);
        github.setStatus('ok');
        expect(feed.current).toBeNull();
    });

    it('hook ausente só vira falha com o Claude ligado', () => {
        sessions.missing = true;
        settings.setProviderEnabled('claude', false);
        sessions.set([]);
        expect(feed.current).toBeNull();
        settings.setProviderEnabled('claude', true);
        sessions.set([]);
        expect(feed.current).toEqual({kind: 'fault', fault: 'hook', resting: false});
    });
});
