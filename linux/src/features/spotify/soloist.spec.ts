import {
    assetUrl,
    buildDate,
    controlMessages,
    hasSession,
    idleExpired,
    keepLines,
    lineEvent,
    needsUpdate,
    recentExits,
    recordExit,
    runArgs,
    setupKeyArgs,
} from './soloist.js';

const VERSION = 'soloist 2.0.0.5 build 1796407327 (20261204) (g9ed23c064a) (linux/x86_64)';

describe('soloist', () => {
    it('escolhe o build pela arquitetura do uname -m', () => {
        expect(assetUrl('x86_64')).toBe('https://soloist-builds.spotifycdn.com/soloist_release_x86_64.tar.gz');
        expect(assetUrl('aarch64\n')).toBe('https://soloist-builds.spotifycdn.com/soloist_release_arm64.tar.gz');
        expect(assetUrl('armv7l')).toBe('https://soloist-builds.spotifycdn.com/soloist_release_arm32.tar.gz');
        expect(assetUrl('riscv64')).toBeNull();
    });

    it('monta os argumentos do player e da chave', () => {
        expect(runArgs('/bin/soloist', '/d', '/c')).toEqual([
            '/bin/soloist',
            '-n',
            'frodo',
            '-D',
            '/d',
            '-C',
            '/c',
            '-i',
            '70',
            '--ws',
            '127.0.0.1:0',
        ]);
        expect(setupKeyArgs('/bin/soloist', '/d')).toEqual(['/bin/soloist', 'setup-api-key', '--data-dir', '/d']);
    });

    it('lê a data do build na versão', () => {
        expect(buildDate(VERSION)).toBe(Date.UTC(2026, 11, 4));
        expect(buildDate('soloist 2.0.0.5')).toBeNull();
    });

    it('pede build novo a 7 dias de expirar', () => {
        const built = Date.UTC(2026, 11, 4);
        const day = 86_400_000;
        expect(needsUpdate(VERSION, built + 82 * day)).toBeFalse();
        expect(needsUpdate(VERSION, built + 83 * day)).toBeTrue();
        expect(needsUpdate(null, built + 200 * day)).toBeFalse();
    });

    it('reconhece login, pareamento e tocando/pausado no log', () => {
        expect(lineEvent('2026-12-04 16:44:21.812: waiting for login — connect to "frodo" from your Spotify app')).toBe('waiting');
        expect(lineEvent('2026-12-04 16:45:25.334: logged in as ana')).toBe('logged-in');
        expect(lineEvent('2026-12-04 16:45:26.608: playing spotify:track:1 "Time" by "Pink Floyd" [0:00 / 7:02]')).toBe('playing');
        expect(lineEvent('2026-12-04 16:46:30.000: paused spotify:track:1 "Time" by "Pink Floyd" [0:33 / 6:59]')).toBe('paused');
        expect(lineEvent('2026-12-04 16:45:26.787: volume changed to 58%')).toBeNull();
    });

    it('só conta como pareado com a pasta do usuário', () => {
        expect(hasSession(['ana-user'])).toBeTrue();
        expect(hasSession([])).toBeFalse();
        expect(hasSession(['outra-coisa'])).toBeFalse();
    });

    it('desliga por ociosidade só depois dos minutos configurados', () => {
        expect(idleExpired(0, 14 * 60_000, 15)).toBeFalse();
        expect(idleExpired(0, 15 * 60_000, 15)).toBeTrue();
    });

    it('duas saídas em um minuto viram erro; saídas antigas não contam', () => {
        const first = recordExit([], 1000);
        expect(first.giveUp).toBeFalse();
        expect(recordExit(first.exits, 30_000).giveUp).toBeTrue();
        expect(recordExit(first.exits, 70_000).giveUp).toBeFalse();
        expect(recentExits([1000, 50_000], 70_000)).toEqual([50_000]);
    });

    it('guarda só as últimas 20 linhas do log', () => {
        let lines: string[] = [];
        for (let i = 0; i < 25; i++) lines = keepLines(lines, `linha ${String(i)}\n`);
        expect(lines.length).toBe(20);
        expect(lines[0]).toBe('linha 5');
        expect(keepLines(lines, '   ')).toEqual(lines);
    });

    it('traduz os comandos do player para o websocket do Soloist', () => {
        const parsed = (command: Parameters<typeof controlMessages>[0]): unknown[] =>
            controlMessages(command).map(text => JSON.parse(text) as unknown);
        expect(parsed({kind: 'pause'})).toEqual([{type: 'command', command: 'pause'}]);
        expect(parsed({kind: 'resume'})).toEqual([{type: 'command', command: 'play'}]);
        expect(parsed({kind: 'next'})).toEqual([{type: 'command', command: 'skip_next'}]);
        expect(parsed({kind: 'previous'})).toEqual([{type: 'command', command: 'skip_prev'}]);
        expect(parsed({kind: 'volume', volume: 140.4})).toEqual([{type: 'command', command: 'set_volume', volume: 100}]);
        expect(parsed({kind: 'shuffle', on: true})).toEqual([{type: 'command', command: 'set_shuffle', enabled: true}]);
        expect(parsed({kind: 'repeat', mode: 'track'})).toEqual([
            {type: 'command', command: 'set_repeat_context', enabled: false},
            {type: 'command', command: 'set_repeat_track', enabled: true},
        ]);
        expect(parsed({kind: 'repeat', mode: 'context'})).toEqual([
            {type: 'command', command: 'set_repeat_track', enabled: false},
            {type: 'command', command: 'set_repeat_context', enabled: true},
        ]);
        expect(parsed({kind: 'repeat', mode: 'off'})).toEqual([
            {type: 'command', command: 'set_repeat_track', enabled: false},
            {type: 'command', command: 'set_repeat_context', enabled: false},
        ]);
    });
});
