import {
    assetFor,
    authenticateArgs,
    authUrl,
    idleExpired,
    isKeyRefused,
    keepLines,
    mprisName,
    recentExits,
    recordExit,
    runArgs,
    sha512Matches,
} from './spotifyd.js';

describe('spotifyd', () => {
    it('escolhe o asset pela arquitetura do uname -m', () => {
        expect(assetFor('x86_64')?.url).toBe(
            'https://github.com/Spotifyd/spotifyd/releases/download/v0.4.2/spotifyd-linux-x86_64-full.tar.gz',
        );
        expect(assetFor('aarch64')?.arch).toBe('aarch64');
        expect(assetFor('arm64\n')?.arch).toBe('aarch64');
        expect(assetFor('amd64')?.arch).toBe('x86_64');
    });

    it('arquitetura sem asset fica sem player', () => {
        expect(assetFor('armv7l')).toBeNull();
        expect(assetFor('riscv64')).toBeNull();
        expect(assetFor('')).toBeNull();
    });

    it('cada asset tem um SHA-512 fixo', () => {
        expect(assetFor('x86_64')?.sha512).toMatch(/^[0-9a-f]{128}$/);
        expect(assetFor('aarch64')?.sha512).toMatch(/^[0-9a-f]{128}$/);
    });

    it('confere o SHA-512 sem ligar para caixa e espaço', () => {
        const hash = assetFor('x86_64')?.sha512 ?? '';
        expect(sha512Matches(`${hash.toUpperCase()}\n`, hash)).toBeTrue();
        expect(sha512Matches('0'.repeat(128), hash)).toBeFalse();
        expect(sha512Matches('', '')).toBeFalse();
    });

    it('monta os argumentos do player', () => {
        expect(runArgs('/bin/spotifyd', '/c')).toEqual([
            '/bin/spotifyd',
            '--no-daemon',
            '--cache-path',
            '/c',
            '--device-name',
            'frodo',
            '--device-type',
            'computer',
            '--disable-discovery',
            '--use-mpris',
            '--backend',
            'pulseaudio',
            '--initial-volume',
            '70',
        ]);
        expect(authenticateArgs('/bin/spotifyd', '/c')).toEqual(['/bin/spotifyd', 'authenticate', '--cache-path', '/c']);
    });

    it('acha o endereço de login na saída do authenticate', () => {
        expect(authUrl('Browse to: https://accounts.spotify.com/authorize?client_id=x&state=y')).toBe(
            'https://accounts.spotify.com/authorize?client_id=x&state=y',
        );
        expect(authUrl('Listening on 127.0.0.1:5588')).toBeNull();
    });

    it('reconhece quando o Spotify recusa a chave das faixas', () => {
        expect(isKeyRefused('[ERROR librespot_core::audio_key] error audio key 0 1')).toBeTrue();
        expect(isKeyRefused('WARN Unable to load key, continuing without decryption: Service unavailable { audio key error }')).toBeTrue();
        expect(isKeyRefused('Using PulseAudioSink with format: S16')).toBeFalse();
    });

    it('nome MPRIS do processo', () => {
        expect(mprisName('4242')).toBe('org.mpris.MediaPlayer2.spotifyd.instance4242');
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
