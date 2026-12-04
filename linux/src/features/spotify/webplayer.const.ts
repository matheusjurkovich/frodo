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
    '--disable-gpu',
    '--disable-site-isolation-trials',
    '--renderer-process-limit=1',
    '--disable-default-apps',
    '--disable-component-extensions-with-background-pages',
    '--disable-breakpad',
    '--disable-domain-reliability',
    '--metrics-recording-only',
    '--no-pings',
    '--disk-cache-size=1048576',
    '--media-cache-size=1048576',
    '--js-flags=--max-old-space-size=96',
    '--blink-settings=imagesEnabled=false',
    '--disable-features=Translate,MediaRouter,OptimizationHints,OptimizationGuideModelDownloading,AutofillServerCommunication,CertificateTransparencyComponentUpdater,InterestFeedContentSuggestions,CalculateNativeWinOcclusion,BackForwardCache,PaintHolding,HeavyAdIntervention',
];

export const ERROR_REASONS = ['initialization', 'authentication', 'account', 'playback'] as const;

export const WEB_PLAYER_SCOPES = ['streaming', 'user-read-email', 'user-read-private'];
