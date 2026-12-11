import type {PendingRequest, SessionState} from '../features/claude/claude-sessions.types.js';
import type {ClassifiedPr} from '../features/github/github.types.js';
import type {MediaTrack} from '../features/media/media-service.types.js';
import type {InterceptedNotification} from '../features/notifications/notification-bridge-service.types.js';
import type {PillActivity} from './activity-feed.types.js';
import {sameActivity, sameSubject} from './activity-subject.js';

const session = (sessionId: string, step = '', status = 'working'): SessionState => ({sessionId, step, status}) as SessionState;
const request = (key: string): PendingRequest => ({key}) as PendingRequest;
const item = (title: string): InterceptedNotification => ({gicon: null, app: 'app', title, body: '', open: () => undefined});
const track = (title: string, coverUrl = ''): MediaTrack => ({title, artist: 'a', app: 'p', coverUrl}) as MediaTrack;

const working = (id: string, step = '', status = 'working'): PillActivity => ({kind: 'claude-working', session: session(id, step, status)});
const pr = (key: string, kind = 'ci'): ClassifiedPr => ({key, kind}) as ClassifiedPr;
const github = (key: string, kind = 'ci', more = 0): PillActivity => ({kind: 'github', pr: pr(key, kind), more});
const fault = (resting: boolean, kind: 'wifi' | 'hook' = 'wifi'): PillActivity => ({kind: 'fault', fault: kind, resting});

describe('sameSubject', () => {
    it('ocioso com ocioso é o mesmo assunto', () => {
        expect(sameSubject(null, null)).toBeTrue();
    });

    it('ocioso com atividade muda de assunto', () => {
        expect(sameSubject(null, {kind: 'volume', percent: 30})).toBeFalse();
    });

    it('tipos diferentes da mesma sessão mudam de assunto', () => {
        expect(sameSubject({kind: 'claude-waiting', session: session('a')}, working('a'))).toBeFalse();
    });

    it('volume e gravação mudam no lugar', () => {
        expect(sameSubject({kind: 'volume', percent: 30}, {kind: 'volume', percent: 31})).toBeTrue();
        expect(sameSubject({kind: 'recording', startedAt: 1}, {kind: 'recording', startedAt: 2})).toBeTrue();
    });

    it('passo novo do claude na mesma sessão muda no lugar', () => {
        expect(sameSubject(working('a', 'Read'), working('a', 'Bash'))).toBeTrue();
        expect(sameSubject(working('a'), working('b'))).toBeFalse();
    });

    it('outro pedido de permissão muda de assunto', () => {
        const ask = (key: string): PillActivity => ({kind: 'claude-permission', session: session('a'), request: request(key)});
        expect(sameSubject(ask('a.1'), ask('a.1'))).toBeTrue();
        expect(sameSubject(ask('a.1'), ask('a.2'))).toBeFalse();
    });

    it('reunião compara título e horário', () => {
        expect(
            sameSubject({kind: 'meeting', title: 'x', startsAt: 1, url: null}, {kind: 'meeting', title: 'x', startsAt: 1, url: null}),
        ).toBeTrue();
        expect(
            sameSubject({kind: 'meeting', title: 'x', startsAt: 1, url: null}, {kind: 'meeting', title: 'x', startsAt: 2, url: null}),
        ).toBeFalse();
    });

    it('notificação compara o próprio item', () => {
        const first = item('oi');
        expect(sameSubject({kind: 'notification', item: first}, {kind: 'notification', item: first})).toBeTrue();
        expect(sameSubject({kind: 'notification', item: first}, {kind: 'notification', item: item('oi')})).toBeFalse();
    });

    it('música troca de assunto só com outra faixa', () => {
        expect(
            sameSubject(
                {kind: 'media', track: track('t', 'a.png'), source: 'mpris'},
                {kind: 'media', track: track('t', 'b.png'), source: 'mpris'},
            ),
        ).toBeTrue();
        expect(
            sameSubject({kind: 'media', track: track('t'), source: 'mpris'}, {kind: 'media', track: track('u'), source: 'mpris'}),
        ).toBeFalse();
    });

    it('decisões do mesmo pedido são o mesmo assunto', () => {
        const decision = (key: string): PillActivity => ({
            kind: 'decision',
            decided: {request: request(key), session: null, decision: 'allow'},
        });
        expect(sameSubject(decision('a'), decision('a'))).toBeTrue();
        expect(sameSubject(decision('a'), decision('b'))).toBeFalse();
    });

    it('falha compara o tipo da falha', () => {
        expect(sameSubject(fault(false), fault(true))).toBeTrue();
        expect(sameSubject(fault(false), fault(false, 'hook'))).toBeFalse();
    });

    it('alerta do github compara o pr e o tipo do alerta', () => {
        expect(sameSubject(github('a', 'ci', 0), github('a', 'ci', 2))).toBeTrue();
        expect(sameSubject(github('a'), github('b'))).toBeFalse();
        expect(sameSubject(github('a', 'ci'), github('a', 'conflict'))).toBeFalse();
    });

    it('sessão esperando compara a sessão', () => {
        expect(
            sameSubject({kind: 'claude-waiting', session: session('a')}, {kind: 'claude-waiting', session: session('a', 'x')}),
        ).toBeTrue();
        expect(sameSubject({kind: 'claude-waiting', session: session('a')}, {kind: 'claude-waiting', session: session('b')})).toBeFalse();
    });
});

describe('sameActivity', () => {
    it('ocioso só é igual a ocioso', () => {
        expect(sameActivity(null, null)).toBeTrue();
        expect(sameActivity(null, {kind: 'volume', percent: 30})).toBeFalse();
    });

    it('assunto diferente nunca é a mesma atividade', () => {
        expect(sameActivity(working('a'), working('b'))).toBeFalse();
        expect(sameActivity(github('a'), github('b'))).toBeFalse();
    });

    it('mesmo assunto com detalhe novo é outra atividade', () => {
        expect(sameActivity({kind: 'recording', startedAt: 1}, {kind: 'recording', startedAt: 2})).toBeFalse();
        expect(sameActivity({kind: 'volume', percent: 30}, {kind: 'volume', percent: 31})).toBeFalse();
        expect(sameActivity(working('a', 'Read'), working('a', 'Bash'))).toBeFalse();
        expect(sameActivity(working('a', 'Read', 'working'), working('a', 'Read', 'waiting'))).toBeFalse();
        expect(sameActivity(fault(false), fault(true))).toBeFalse();
        expect(
            sameActivity({kind: 'meeting', title: 'x', startsAt: 1, url: null}, {kind: 'meeting', title: 'x', startsAt: 1, url: 'u'}),
        ).toBeFalse();
        expect(sameActivity(github('a', 'ci', 0), github('a', 'ci', 2))).toBeFalse();
        expect(
            sameActivity(
                {kind: 'media', track: track('t', 'a.png'), source: 'mpris'},
                {kind: 'media', track: track('t', 'b.png'), source: 'mpris'},
            ),
        ).toBeFalse();
    });

    it('mesmo assunto e mesmos detalhes é a mesma atividade', () => {
        const first = item('oi');
        const ask = (key: string): PillActivity => ({kind: 'claude-permission', session: session('a'), request: request(key)});
        const decision: PillActivity = {kind: 'decision', decided: {request: request('k'), session: null, decision: 'allow'}};
        expect(sameActivity({kind: 'recording', startedAt: 1}, {kind: 'recording', startedAt: 1})).toBeTrue();
        expect(sameActivity({kind: 'volume', percent: 30}, {kind: 'volume', percent: 30})).toBeTrue();
        expect(sameActivity(working('a', 'Read'), working('a', 'Read'))).toBeTrue();
        expect(sameActivity({kind: 'claude-waiting', session: session('a')}, {kind: 'claude-waiting', session: session('a')})).toBeTrue();
        expect(sameActivity(ask('a.1'), ask('a.1'))).toBeTrue();
        expect(sameActivity(decision, {...decision})).toBeTrue();
        expect(sameActivity(fault(true), fault(true))).toBeTrue();
        expect(
            sameActivity({kind: 'meeting', title: 'x', startsAt: 1, url: 'u'}, {kind: 'meeting', title: 'x', startsAt: 1, url: 'u'}),
        ).toBeTrue();
        expect(sameActivity({kind: 'notification', item: first}, {kind: 'notification', item: first})).toBeTrue();
        expect(sameActivity(github('a', 'ci', 2), github('a', 'ci', 2))).toBeTrue();
        expect(
            sameActivity(
                {kind: 'media', track: track('t', 'a.png'), source: 'mpris'},
                {kind: 'media', track: track('t', 'a.png'), source: 'spotify'},
            ),
        ).toBeTrue();
    });
});
