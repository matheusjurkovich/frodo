import {
    assetFor,
    authUrl,
    hasStoredCredentials,
    idleExpired,
    isKeyRefused,
    keepLines,
    recentExits,
    recordExit,
    runArgs,
    sha256Matches,
} from './librespot.js';

describe('librespot', () => {
    it('escolhe o asset pela arquitetura do uname -m', () => {
        expect(assetFor('x86_64')?.url).toBe(
            'https://github.com/devgianlu/go-librespot/releases/download/v0.10.7/go-librespot_linux_x86_64.tar.gz',
        );
        expect(assetFor('aarch64')?.url).toBe(
            'https://github.com/devgianlu/go-librespot/releases/download/v0.10.7/go-librespot_linux_arm64.tar.gz',
        );
        expect(assetFor('arm64\n')?.arch).toBe('arm64');
        expect(assetFor('amd64')?.arch).toBe('x86_64');
    });

    it('arquitetura sem asset fica sem player', () => {
        expect(assetFor('armv7l')).toBeNull();
        expect(assetFor('riscv64')).toBeNull();
        expect(assetFor('')).toBeNull();
    });

    it('cada asset tem um SHA-256 fixo', () => {
        expect(assetFor('x86_64')?.sha256).toMatch(/^[0-9a-f]{64}$/);
        expect(assetFor('aarch64')?.sha256).toMatch(/^[0-9a-f]{64}$/);
    });

    it('confere o SHA-256 sem ligar para caixa e espaço', () => {
        const hash = assetFor('x86_64')?.sha256 ?? '';
        expect(sha256Matches(`${hash.toUpperCase()}\n`, hash)).toBeTrue();
        expect(sha256Matches('0'.repeat(64), hash)).toBeFalse();
        expect(sha256Matches('', '')).toBeFalse();
    });

    it('monta os argumentos do player', () => {
        expect(runArgs('/bin/go-librespot', '/c')).toEqual([
            '/bin/go-librespot',
            '--config_dir',
            '/c',
            '-c',
            'device_name=frodo',
            '-c',
            'device_type=computer',
            '-c',
            'audio_backend=pulseaudio',
            '-c',
            'zeroconf_enabled=false',
            '-c',
            'credentials.type=device_auth',
            '-c',
            'mpris_enabled=true',
            '-c',
            'initial_volume=70',
        ]);
    });

    it('acha o endereço de pareamento no log', () => {
        expect(
            authUrl(
                'level=info msg="to complete authentication visit https://spotify.com/pair?code=AB12 and, if prompted, enter code AB12"',
            ),
        ).toBe('https://spotify.com/pair?code=AB12');
        expect(authUrl('level=info msg="api server listening on 127.0.0.1:3678"')).toBeNull();
    });

    it('reconhece quando o Spotify recusa a chave da faixa', () => {
        expect(isKeyRefused('level=error msg="failed retrieving audio key: failed retrieving aes key with code 1"')).toBeTrue();
        expect(isKeyRefused('level=info msg="running go-librespot 0.10.7"')).toBeFalse();
    });

    it('só conta como logado com usuário gravado no state.json', () => {
        expect(hasStoredCredentials('{"credentials":{"username":"ana","data":"eA=="}}')).toBeTrue();
        expect(hasStoredCredentials('{"device_id":"x","credentials":{"username":"","data":null}}')).toBeFalse();
        expect(hasStoredCredentials('{"device_id":"x"}')).toBeFalse();
        expect(hasStoredCredentials('não é json')).toBeFalse();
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

    it('guarda só as últimas 20 linhas do stderr', () => {
        let lines: string[] = [];
        for (let i = 0; i < 25; i++) lines = keepLines(lines, `linha ${String(i)}\n`);
        expect(lines.length).toBe(20);
        expect(lines[0]).toBe('linha 5');
        expect(keepLines(lines, '   ')).toEqual(lines);
    });
});
