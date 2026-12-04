export const BROWSER_CANDIDATES = [
    'google-chrome-stable',
    'google-chrome',
    'chromium',
    'chromium-browser',
    'brave-browser',
    'microsoft-edge-stable',
];

export const SDK_URL = 'https://sdk.scdn.co/spotify-player.js';

export const INITIAL_VOLUME = 0.7;

export const BROWSER_FLAGS = [
    '--headless=new',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-sync',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
    '--autoplay-policy=no-user-gesture-required',
];

export const ERROR_REASONS = ['initialization', 'authentication', 'account', 'playback'] as const;
