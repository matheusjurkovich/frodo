import {cp, mkdir, readdir, readFile, rm, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {appTexts} from './app-texts.js';
import {chooseLanguage, LANGUAGES} from './i18n/languages.js';

const SITE = import.meta.dirname;
const DIST = join(SITE, 'dist');
const COPIED = ['css', 'js', 'fonts', 'img'];
const HOME = 'https://matheusjurkovich.github.io/frodo/';
const MACOS_VERSION = '1.4.0';
const FIRST_VISIT = `<script>
            {
                const chooseLanguage = ${chooseLanguage};
                let saved = null;
                try {
                    saved = localStorage.getItem('frodo-language');
                } catch {}
                const code = chooseLanguage(saved, navigator.languages, ${JSON.stringify(LANGUAGES.map(({code}) => code))});
                const inside = document.referrer.startsWith(location.origin + location.pathname);
                if (code !== 'en' && !inside) location.replace(code + '/' + location.hash);
            }
        </script>`;

const leaves = (value, path = '') =>
    typeof value === 'string'
        ? [[path, value]]
        : Object.entries(value).flatMap(([key, child]) => leaves(child, path === '' ? key : `${path}.${key}`));

export function render(template, texts) {
    const known = new Map(leaves(texts));
    const used = new Set();
    const fill = source =>
        source.replace(/\{\{([\w.]+)\}\}/g, (_, path) => {
            if (!known.has(path)) throw new Error(`Texto que falta: ${path}`);
            used.add(path);
            return fill(known.get(path));
        });
    const page = fill(template);
    const unused = [...known.keys()].filter(path => !used.has(path));
    if (unused.length > 0) throw new Error(`Texto sem uso: ${unused.join(', ')}`);
    return page;
}

function languageLink(other, current) {
    const mark = other.code === current ? ' aria-current="true"' : '';
    return `<a href="${other.folder || './'}" hreflang="${other.locale}" lang="${other.locale}" data-language="${other.code}"${mark}>${other.name}</a>`;
}

function pageTexts({code, name, folder, locale, region}, script, {copy, copied, pause, play}) {
    const [[track, artist]] = script.tracks;
    const alternates = [['x-default', ''], ...LANGUAGES.map(other => [other.locale, other.folder])];
    return {
        locale,
        region,
        name,
        track,
        artist,
        macos: MACOS_VERSION,
        short: code.toUpperCase(),
        url: HOME + folder,
        firstVisit: folder === '' ? FIRST_VISIT : '',
        alternates: alternates
            .map(([lang, path]) => `<link rel="alternate" hreflang="${lang}" href="${HOME}${path}" />`)
            .join('\n        '),
        languages: LANGUAGES.map(other => languageLink(other, code)).join(''),
        scriptTexts: JSON.stringify({...script, copy, copied, pause, play}).replaceAll('<', '\\u003c'),
    };
}

export async function pages() {
    const template = await readFile(join(SITE, 'index.html'), 'utf8');
    const built = new Map();
    for (const language of LANGUAGES) {
        const {script, ...shown} = (await import(`./i18n/${language.code}.js`)).default;
        const {copied, play, ...app} = appTexts(language.code);
        const page = render(template, {...shown, app, page: pageTexts(language, script, {...app, copied, play})});
        const placed = language.folder === '' ? page : page.replace(/(src|href)="(?!https:|#)([^"]+)"/g, '$1="../$2"');
        built.set(`${language.folder}index.html`, placed);
    }
    return built;
}

async function iconSource(name) {
    for (const path of [join(SITE, 'icons', `${name}.svg`), join(SITE, '..', 'shared', 'icons', `frodo-${name}-symbolic.svg`)]) {
        const source = await readFile(path, 'utf8').catch(() => null);
        if (source) return source;
    }
    throw new Error(`Ícone não encontrado: ${name}`);
}

export async function sprite(names) {
    const symbols = await Promise.all(
        [...new Set(names)].sort().map(async name => {
            const source = await iconSource(name);
            const box = source.match(/viewBox="([^"]+)"/)[1];
            const shapes = source.match(/<svg[^>]*>([\s\S]*)<\/svg>/)[1].trim();
            return `<symbol id="${name}" viewBox="${box}">${shapes}</symbol>`;
        }),
    );
    return `<svg xmlns="http://www.w3.org/2000/svg">${symbols.join('')}</svg>\n`;
}

async function citedIcons() {
    const scripts = (await readdir(join(SITE, 'js'))).map(name => join(SITE, 'js', name));
    const sources = await Promise.all([join(SITE, 'index.html'), ...scripts].map(path => readFile(path, 'utf8')));
    return [...sources.join('\n').matchAll(/icons\.svg#([a-z-]+)/g)].map(match => match[1]);
}

export async function build() {
    await rm(DIST, {recursive: true, force: true});
    await mkdir(DIST);
    await Promise.all(COPIED.map(name => cp(join(SITE, name), join(DIST, name), {recursive: true})));
    for (const [path, page] of await pages()) {
        await mkdir(dirname(join(DIST, path)), {recursive: true});
        await writeFile(join(DIST, path), page);
    }
    await writeFile(join(DIST, 'icons.svg'), await sprite(await citedIcons()));
    return DIST;
}

if (process.argv[1] === import.meta.filename) console.log(await build());
