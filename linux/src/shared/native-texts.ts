import {NATIVE_SOURCES, NETWORK_NAME, PLURAL_SAMPLES} from './native-texts.const.js';
import type {NativeLookup, NativeSource, NativeTextId, NativeTexts, NativeTranslate} from './native-texts.types.js';

function shownForms({msgid, context, plural, domain}: NativeSource, lookup: NativeLookup): string[] {
    if (plural === undefined) return [lookup.text(msgid, context, domain)];
    return [...new Set(PLURAL_SAMPLES.map(n => lookup.plural(msgid, plural, n)))];
}

function pattern(form: string): RegExp {
    const escaped = form.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
    return new RegExp(`^${escaped.replace('%d', '(\\d+)').replace('%s', '(.+)').replace('%%', '%')}$`);
}

export function nativeTranslator(
    lookup: NativeLookup,
    texts: NativeTexts,
    ids = Object.keys(NATIVE_SOURCES) as readonly NativeTextId[],
): NativeTranslate {
    const exact = new Map<string, string>();
    const patterns: [RegExp, string][] = [];
    for (const id of ids)
        for (const form of shownForms(NATIVE_SOURCES[id], lookup)) {
            if (/%[ds]/.test(form)) patterns.push([pattern(form), texts[id]]);
            else exact.set(form, texts[id]);
        }
    const filled: NativeTranslate = shown => {
        for (const [form, text] of patterns) {
            const value = form.exec(shown)?.[1];
            if (value !== undefined) return text.replace(/%[ds]/, () => value);
        }
        return null;
    };
    return shown => {
        const [, name, security = '', strength = ''] = NETWORK_NAME.exec(shown) ?? [];
        const network = [name, exact.get(security), filled(strength)];
        return exact.get(shown) ?? (network.every(Boolean) ? network.join(', ') : filled(shown));
    };
}

export class NativeText {
    readonly #translate: NativeTranslate;
    #original: string;
    #shown: string;

    constructor(original: string, translate: NativeTranslate) {
        this.#translate = translate;
        this.#original = original;
        this.#shown = translate(original) ?? original;
    }

    get original(): string {
        return this.#original;
    }

    get shown(): string {
        return this.#shown;
    }

    update(text: string): void {
        if (text === this.#shown) return;
        this.#original = text;
        this.#shown = this.#translate(text) ?? text;
    }
}
