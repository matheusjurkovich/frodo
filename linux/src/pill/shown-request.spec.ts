import type {DecidedRequest, PendingRequest, SessionState} from '../features/claude/claude-sessions.types.js';
import {AllowGuard} from '../shared/allow-guard.js';
import type {PillActivity} from './activity-feed.types.js';
import {requestOrigin, requestPlace, requestText, shownRequest} from './shown-request.js';

describe('shownRequest', () => {
    const request = {id: 'r1'} as unknown as PendingRequest;
    const session = {} as unknown as SessionState;

    it('devolve o pedido de uma atividade de permissão', () => {
        expect(shownRequest({kind: 'claude-permission', session, request}, false)).toBe(request);
    });

    it('durante a espiada da hora o pedido não está na tela', () => {
        expect(shownRequest({kind: 'claude-permission', session, request}, true)).toBeNull();
    });

    it('sem atividade não há pedido', () => {
        expect(shownRequest(null, false)).toBeNull();
    });

    it('gravação não tem pedido', () => {
        expect(shownRequest({kind: 'recording', startedAt: 0}, false)).toBeNull();
    });

    it('confirmação de decisão não tem pedido', () => {
        const decided = {request} as unknown as DecidedRequest;
        expect(shownRequest({kind: 'decision', decided}, false)).toBeNull();
    });
});

describe('requestPlace', () => {
    const session = {} as unknown as SessionState;
    const asking = (key: string): PillActivity => ({kind: 'claude-permission', session, request: {key} as unknown as PendingRequest});
    const working = (step: string): PillActivity => ({kind: 'claude-working', session: {step} as unknown as SessionState});
    const guarded = (activity: PillActivity, queue: PillActivity[]): AllowGuard => {
        const guard = new AllowGuard();
        guard.place(requestPlace(activity, queue), 1000);
        return guard;
    };
    const blockedAfter = (activity: PillActivity, queue: PillActivity[]): boolean => {
        const guard = guarded(asking('a'), [working('lendo')]);
        guard.place(requestPlace(activity, queue), 5000);
        return guard.blocked(null, 5100);
    };

    it('trava o clique no pedido que acabou de aparecer', () => {
        expect(guarded(asking('a'), []).blocked(null, 1100)).toBeTrue();
        expect(guarded(asking('a'), []).blocked(null, 1600)).toBeFalse();
    });

    it('trava de novo quando outro pedido entra no lugar', () => {
        expect(blockedAfter(asking('b'), [working('lendo')])).toBeTrue();
    });

    it('trava de novo quando o contador da fila some e desloca os botões', () => {
        expect(blockedAfter(asking('a'), [])).toBeTrue();
    });

    it('não trava quando só muda o passo de outra sessão na fila', () => {
        expect(blockedAfter(asking('a'), [working('testando')])).toBeFalse();
    });

    it('trava de novo quando o pedido volta depois de uma notificação', () => {
        const guard = guarded(asking('a'), []);
        guard.place(requestPlace({kind: 'volume', percent: 40}, [asking('a')]), 5000);
        guard.place(requestPlace(asking('a'), []), 9000);
        expect(guard.blocked(null, 9100)).toBeTrue();
    });
});

describe('requestText', () => {
    const request = (summary: string, detail?: string): PendingRequest =>
        ({summary, ...(detail === undefined ? {} : {detail})}) as unknown as PendingRequest;

    it('mostra o comando inteiro quando o resumo foi cortado', () => {
        const command = 'npm --prefix linux run check && rm -rf dist';
        expect(requestText(request('npm --prefix linux run check && rm -rf…', command))).toBe(command);
    });

    it('junta as linhas do comando', () => {
        expect(requestText(request('npm --prefix linux ci npm --prefix linu…', 'npm --prefix linux ci\n  npm --prefix linux test '))).toBe(
            'npm --prefix linux ci npm --prefix linux test',
        );
    });

    it('mantém o nome do arquivo e da ferramenta MCP', () => {
        expect(requestText(request('main.ts', '/home/eu/p/src/main.ts'))).toBe('main.ts');
        expect(requestText(request('update (1a59c906-04da-521d-bda7-7f71b9f…', '{"id":1}'))).toBe(
            'update (1a59c906-04da-521d-bda7-7f71b9f…',
        );
    });

    it('usa o resumo quando não há detalhe', () => {
        expect(requestText(request('WebFetch'))).toBe('WebFetch');
    });
});

describe('requestOrigin', () => {
    const origin = (tool: string, summary: string): string =>
        requestOrigin({
            kind: 'claude-permission',
            session: {repo: 'field-api'} as unknown as SessionState,
            request: {tool, summary} as unknown as PendingRequest,
        });

    it('diz a ferramenta e o repositório', () => {
        expect(origin('Bash', 'npm test')).toBe('Bash · field-api');
        expect(origin('Edit', 'main.ts')).toBe('Edit · field-api');
    });

    it('não repete a ferramenta que já está na primeira linha', () => {
        expect(origin('WebFetch', 'WebFetch')).toBe('field-api');
        expect(origin('mcp__github__create_issue', 'create_issue (github)')).toBe('field-api');
    });
});
