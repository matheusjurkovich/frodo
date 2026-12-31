import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {readdir, readFile, stat} from 'node:fs/promises';
import {join, posix} from 'node:path';
import {before, test} from 'node:test';
import {promisify} from 'node:util';
import {build, sprite} from '../build.mjs';
import {LANGUAGES} from '../i18n/languages.js';

const LIMIT_BYTES = 300 * 1024;
const PAGES = LANGUAGES.map(({folder}) => `${folder}index.html`);
const HOME = 'https://matheusjurkovich.github.io/frodo/';
let dist;
let files;

before(async () => {
    dist = await build();
    const names = await readdir(dist, {recursive: true});
    const all = await Promise.all(names.map(async name => ({name, info: await stat(join(dist, name))})));
    files = all.filter(({info}) => info.isFile());
});

const text = name => readFile(join(dist, name), 'utf8');
const texts = async pattern => (await Promise.all(files.filter(({name}) => pattern.test(name)).map(({name}) => text(name)))).join('\n');

test('todo ícone citado existe no icons.svg', async () => {
    const icons = await text('icons.svg');
    const cited = [...(await texts(/\.(html|js)$/)).matchAll(/icons\.svg#([a-z-]+)/g)].map(match => match[1]);
    assert.ok(cited.length > 20);
    for (const name of cited) assert.ok(icons.includes(`<symbol id="${name}"`), name);
});

test('ícone que não existe derruba o build com o nome dele', async () => {
    await assert.rejects(sprite(['github', 'nao-existe']), /nao-existe/);
});

test('todo arquivo citado na página, no estilo e no script existe', async () => {
    const cited = [];
    for (const {name} of files.filter(file => /\.(html|css|js)$/.test(file.name))) {
        const source = await text(name);
        const beside = path => posix.join(posix.dirname(name), path);
        for (const [, path] of source.matchAll(/(?:src|href)="(?!https:|#)([^"#]+)/g))
            cited.push(path.endsWith('/') ? `${beside(path)}index.html` : beside(path));
        for (const [, path] of source.matchAll(/url\(['"]?([^'")]+)/g)) cited.push(beside(path));
        for (const [, path] of source.matchAll(/(?:from|import\() ?'(\.[^']+)'/g)) cited.push(beside(path));
        for (const [, path] of source.matchAll(/'(img\/[^']+)'/g)) cited.push(path);
    }
    const names = files.map(({name}) => name);
    for (const kind of ['css/', 'js/', 'fonts/', 'img/'])
        assert.ok(
            cited.some(path => path.startsWith(kind)),
            kind,
        );
    for (const path of cited) assert.ok(names.includes(posix.normalize(path)), path);
});

test('todo script tem sintaxe válida', async () => {
    const scripts = files.filter(({name}) => name.endsWith('.js'));
    await Promise.all(scripts.map(({name}) => promisify(execFile)(process.execPath, ['--check', join(dist, name)])));
});

test('todo script é pedido junto com a página', async () => {
    const page = await text('index.html');
    for (const {name} of files.filter(file => file.name.endsWith('.js'))) assert.match(page, new RegExp(`(?:src|href)="${name}"`));
});

test('abrir uma página baixa até 300 KB em qualquer idioma', () => {
    const size = list => list.reduce((sum, {info}) => sum + info.size, 0);
    const shared = size(files.filter(({name}) => !name.includes('LICENSE') && !name.endsWith('.html')));
    for (const page of PAGES) {
        const total = shared + size(files.filter(({name}) => name === page));
        assert.ok(total <= LIMIT_BYTES, `${page}: ${total} bytes`);
    }
});

test('nada é pedido a servidor de terceiros', async () => {
    assert.doesNotMatch(
        await texts(/\.html$/),
        /<(?:script|img|source)[^>]+src="https?:|<link(?![^>]+(?:canonical|alternate))[^>]+href="https?:/,
    );
    assert.doesNotMatch(await texts(/\.css$/), /url\(["']?https?:|@import/);
    assert.doesNotMatch(await texts(/\.js$/), /fetch\(|(?:from|import\() ?['"]https?:/);
});

test('every language has its own finished page', async () => {
    const htmls = files.filter(({name}) => name.endsWith('.html')).map(({name}) => name);
    assert.deepEqual(htmls.sort(), [...PAGES].sort());
    for (const {folder, locale} of LANGUAGES) {
        const page = await text(`${folder}index.html`);
        assert.ok(page.includes(`<html lang="${locale}">`), folder);
        assert.doesNotMatch(page, /\{\{|undefined|\[object/);
    }
});

test('every page points to itself and to the others', async () => {
    for (const {folder} of LANGUAGES) {
        const page = await text(`${folder}index.html`);
        assert.ok(page.includes(`<link rel="canonical" href="${HOME}${folder}" />`), folder);
        assert.ok(page.includes(`<link rel="alternate" hreflang="x-default" href="${HOME}" />`));
        for (const other of LANGUAGES)
            assert.ok(page.includes(`<link rel="alternate" hreflang="${other.locale}" href="${HOME}${other.folder}" />`), other.code);
    }
});

test('only the root sends people to their language', async () => {
    for (const {folder} of LANGUAGES) assert.equal((await text(`${folder}index.html`)).includes('location.replace'), folder === '');
});

test('the pill and the island speak like the extension', async () => {
    const german = await text('de/index.html');
    for (const shown of ['Einmal erlauben', 'Ablehnen', 'Do., 31. Dez.', '48 Titel']) assert.ok(german.includes(shown), shown);
    assert.ok((await text('ja/index.html')).includes('12月31日(木)'));
    assert.ok((await text('index.html')).includes('Thu, Dec 31'));
});
