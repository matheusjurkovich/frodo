import type {Catalog} from './i18n/catalog.types.js';

export type NativeTexts = Catalog['native'];
export type NativeTextId = keyof NativeTexts;

export interface NativeSource {
    readonly msgid: string;
    readonly context?: string;
    readonly plural?: string;
    readonly domain?: string;
}

export interface NativeLookup {
    readonly text: (msgid: string, context?: string, domain?: string) => string;
    readonly plural: (one: string, many: string, n: number) => string;
}

export type NativeTranslate = (shown: string) => string | null;
