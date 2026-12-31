import {NativeText, nativeTranslator} from './native-texts.js';
import type {NativeLookup, NativeTexts} from './native-texts.types.js';

const NATIVE: Partial<Record<string, string>> = {
    'All Networks': 'Todas as redes',
    'Quick settings button title|Power Mode': 'Modo de energia',
    'Power profile|Balanced': 'Balanceado',
    'Connect to %s': 'Conectar a %s',
    'NetworkManager|Wi-Fi': 'WLAN',
    Secure: 'Seguro',
    'Signal strength %s%%': 'Força do sinal %s%%',
};

const lookup: NativeLookup = {
    text: (msgid, context, domain) => NATIVE[[domain, context, msgid].filter(Boolean).join('|')] ?? msgid,
    plural: (_one, _many, n) => (n === 1 ? '%d conectado' : '%d conectados'),
};

const texts = {
    allNetworks: 'All networks',
    powerMode: 'Power mode',
    balanced: 'Balanced',
    connectTo: 'Connect to %s',
    networksConnected: '%d networks connected',
    devicesConnected: '%d devices connected',
    wifiDevice: 'Wi-Fi',
    secure: 'Secure',
    signalStrength: 'Signal strength %s%',
} as unknown as NativeTexts;

describe('nativeTranslator', () => {
    const translate = nativeTranslator(lookup, texts);

    it('finds the frodo text for a text gnome wrote', () => {
        expect(translate('Todas as redes')).toBe('All networks');
        expect(translate('Modo de energia')).toBe('Power mode');
        expect(translate('Balanceado')).toBe('Balanced');
    });

    it('keeps the number and the name in the middle of a text', () => {
        const devices = nativeTranslator(lookup, texts, ['devicesConnected']);
        expect(devices('1 conectado')).toBe('1 devices connected');
        expect(devices('3 conectados')).toBe('3 devices connected');
        expect(translate('Conectar a Fone (preto)')).toBe('Connect to Fone (preto)');
    });

    it('tells apart texts gnome writes the same way by the ones asked for', () => {
        expect(nativeTranslator(lookup, texts, ['networksConnected'])('3 conectados')).toBe('3 networks connected');
        expect(nativeTranslator(lookup, texts, ['networksConnected'])('Balanceado')).toBeNull();
    });

    it('finds a text that comes from another program', () => {
        expect(translate('WLAN')).toBe('Wi-Fi');
    });

    it('translates what gnome says about a network and keeps its name', () => {
        expect(translate('Balanceado, Seguro, Força do sinal 80%')).toBe('Balanceado, Secure, Signal strength 80%');
        expect(translate('Conectar a Casa, 2, Seguro, Força do sinal 7%')).toBe('Conectar a Casa, 2, Secure, Signal strength 7%');
        expect(translate('Casa, Seguro, Teclado')).toBeNull();
    });

    it('leaves names from outside alone', () => {
        expect(translate('Casa 5G')).toBeNull();
        expect(translate('')).toBeNull();
    });
});

describe('NativeText', () => {
    const translate = nativeTranslator(lookup, texts);

    it('shows the frodo text and remembers the one from gnome', () => {
        const text = new NativeText('Balanceado', translate);
        expect([text.shown, text.original]).toEqual(['Balanced', 'Balanceado']);
    });

    it('gives back the latest text gnome wrote', () => {
        const text = new NativeText('Balanceado', translate);
        text.update('Casa 5G');
        expect([text.shown, text.original]).toEqual(['Casa 5G', 'Casa 5G']);
        text.update('Todas as redes');
        expect([text.shown, text.original]).toEqual(['All networks', 'Todas as redes']);
    });

    it('does not take its own text as if gnome had written it', () => {
        const text = new NativeText('Todas as redes', translate);
        text.update(text.shown);
        expect(text.original).toBe('Todas as redes');
    });
});
