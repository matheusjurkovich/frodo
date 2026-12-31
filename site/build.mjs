import {cp, mkdir, readdir, readFile, rm, writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const SITE = import.meta.dirname;
const DIST = join(SITE, 'dist');
const COPIED = ['index.html', 'css', 'js', 'fonts', 'img'];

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
    await writeFile(join(DIST, 'icons.svg'), await sprite(await citedIcons()));
    return DIST;
}

if (process.argv[1] === import.meta.filename) console.log(await build());
