import {BROWSER_FLAGS, ERROR_REASONS, INITIAL_VOLUME, SDK_URL} from './webplayer.const.js';
import type {WebPlayerEvent} from './webplayer.types.js';

export function findBrowser(candidates: readonly string[], lookup: (name: string) => string | null): string | null {
    for (const name of candidates) {
        const path = lookup(name);
        if (path !== null) return path;
    }
    return null;
}

export function browserArgs(binary: string, profileDir: string, url: string): string[] {
    return [binary, ...BROWSER_FLAGS, `--user-data-dir=${profileDir}`, url];
}

export function playerPage(deviceName: string): string {
    const name = JSON.stringify(deviceName);
    const reasons = JSON.stringify(ERROR_REASONS);
    return `<!doctype html>
<html><head><meta charset="utf-8"><title>frodo</title></head><body>
<script>
const send = params => fetch('event?' + new URLSearchParams(params)).catch(() => undefined);
window.onSpotifyWebPlaybackSDKReady = () => {
    const player = new Spotify.Player({
        name: ${name},
        volume: ${String(INITIAL_VOLUME)},
        getOAuthToken: callback => {
            fetch('token').then(response => response.text()).then(callback).catch(() => send({kind: 'error', reason: 'authentication', message: 'token'}));
        },
    });
    player.addListener('ready', () => send({kind: 'ready'}));
    player.addListener('not_ready', () => send({kind: 'not-ready'}));
    player.addListener('player_state_changed', state => send({kind: 'state', playing: String(state !== null && !state.paused)}));
    for (const reason of ${reasons}) {
        player.addListener(reason + '_error', error => send({kind: 'error', reason, message: String(error && error.message)}));
    }
    player.connect();
};
</script>
<script src="${SDK_URL}"></script>
</body></html>
`;
}

function params(query: string): Map<string, string> {
    const map = new Map<string, string>();
    for (const pair of query.split('&')) {
        if (pair === '') continue;
        const index = pair.indexOf('=');
        const key = index < 0 ? pair : pair.slice(0, index);
        const value = index < 0 ? '' : pair.slice(index + 1);
        try {
            map.set(decodeURIComponent(key.replace(/\+/g, ' ')), decodeURIComponent(value.replace(/\+/g, ' ')));
        } catch {
            continue;
        }
    }
    return map;
}

export function parseEvent(query: string | null): WebPlayerEvent | null {
    if (query === null) return null;
    const values = params(query);
    switch (values.get('kind')) {
        case 'ready':
            return {kind: 'ready'};
        case 'not-ready':
            return {kind: 'not-ready'};
        case 'state':
            return {kind: 'state', playing: values.get('playing') === 'true'};
        case 'error':
            return {kind: 'error', reason: values.get('reason') ?? '', message: values.get('message') ?? ''};
        default:
            return null;
    }
}
