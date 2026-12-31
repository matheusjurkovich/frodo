import {NativeText, nativeTranslator} from './native-texts.js';
import type {NativeLookup, NativeTexts} from './native-texts.types.js';

const NATIVE: Partial<Record<string, string>> = {
    'All Networks': 'Todas as redes',
    'Quick settings button title|Power Mode': 'Modo de energia',
    'Power profile|Balanced': 'Balanceado',
    'Connect to %s': 'Conectar a %s',
};

const lookup: NativeLookup = {
    text: (msgid, context) => NATIVE[context ? `${context}|${msgid}` : msgid] ?? msgid,
    plural: (one, many, n) => (one === '%d Connected' ? (n === 1 ? '%d conectado' : '%d conectados') : n === 1 ? one : many),
};

const texts = {
    allNetworks: 'All networks',
    powerMode: 'Power mode',
    balanced: 'Balanced',
    connectTo: 'Connect to %s',
    devicesConnected: '%d connected',
} as unknown as NativeTexts;

describe('nativeTranslator', () => {
    const translate = nativeTranslator(lookup, texts);

    it('finds the frodo text for a text gnome wrote', () => {
        expect(translate('Todas as redes')).toBe('All networks');
        expect(translate('Modo de energia')).toBe('Power mode');
        expect(translate('Balanceado')).toBe('Balanced');
    });

    it('keeps the number and the name in the middle of a text', () => {
        expect(translate('1 conectado')).toBe('1 connected');
        expect(translate('3 conectados')).toBe('3 connected');
        expect(translate('Conectar a Fone (preto)')).toBe('Connect to Fone (preto)');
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
