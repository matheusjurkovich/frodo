import {NATIVE_SOURCES, PLURAL_SAMPLES} from './native-texts.const.js';
import type {NativeLookup, NativeSource, NativeTextId, NativeTexts, NativeTranslate} from './native-texts.types.js';

function shownForms({msgid, context, plural}: NativeSource, lookup: NativeLookup): string[] {
    if (plural === undefined) return [lookup.text(msgid, context)];
    return [...new Set(PLURAL_SAMPLES.map(n => lookup.plural(msgid, plural, n)))];
}

function pattern(form: string): RegExp {
    const escaped = form.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
    return new RegExp(`^${escaped.replace('%d', '(\\d+)').replace('%s', '(.+)')}$`);
}

export function nativeTranslator(lookup: NativeLookup, texts: NativeTexts): NativeTranslate {
    const exact = new Map<string, string>();
    const patterns: [RegExp, string][] = [];
    for (const [id, source] of Object.entries(NATIVE_SOURCES) as [NativeTextId, NativeSource][])
        for (const form of shownForms(source, lookup)) {
            if (/%[ds]/.test(form)) patterns.push([pattern(form), texts[id]]);
            else exact.set(form, texts[id]);
        }
    return shown => {
        const known = exact.get(shown);
        if (known !== undefined) return known;
        for (const [form, text] of patterns) {
            const value = form.exec(shown)?.[1];
            if (value !== undefined) return text.replace(/%[ds]/, () => value);
        }
        return null;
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
