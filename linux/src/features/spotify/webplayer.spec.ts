import {browserArgs, findBrowser, parseEvent, playerPage} from './webplayer.js';

describe('webplayer', () => {
    it('acha o primeiro navegador da lista que existe', () => {
        const paths: Record<string, string> = {chromium: '/usr/bin/chromium', 'google-chrome': '/usr/bin/google-chrome'};
        expect(findBrowser(['google-chrome-stable', 'google-chrome', 'chromium'], name => paths[name] ?? null)).toBe(
            '/usr/bin/google-chrome',
        );
        expect(findBrowser(['brave-browser'], () => null)).toBeNull();
    });

    it('liga o navegador sem janela, com perfil próprio e autoplay', () => {
        const argv = browserArgs('/usr/bin/google-chrome', '/cache/frodo/webplayer', 'http://127.0.0.1:4000/abc/');
        expect(argv[0]).toBe('/usr/bin/google-chrome');
        expect(argv).toContain('--headless=new');
        expect(argv).toContain('--autoplay-policy=no-user-gesture-required');
        expect(argv).toContain('--user-data-dir=/cache/frodo/webplayer');
        expect(argv.at(-1)).toBe('http://127.0.0.1:4000/abc/');
    });

    it('a página carrega o SDK com o nome do dispositivo e pede o token por caminho relativo', () => {
        const page = playerPage('frodo');
        expect(page).toContain('https://sdk.scdn.co/spotify-player.js');
        expect(page).toContain('name: "frodo"');
        expect(page).toContain("fetch('token')");
    });

    it('lê os eventos que a página manda', () => {
        expect(parseEvent('kind=ready')).toEqual({kind: 'ready'});
        expect(parseEvent('kind=state&playing=true')).toEqual({kind: 'state', playing: true});
        expect(parseEvent('kind=state&playing=false')).toEqual({kind: 'state', playing: false});
        expect(parseEvent('kind=error&reason=account&message=Premium+required%21')).toEqual({
            kind: 'error',
            reason: 'account',
            message: 'Premium required!',
        });
        expect(parseEvent('kind=outro')).toBeNull();
        expect(parseEvent(null)).toBeNull();
    });
});
