import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {readdir, readFile, stat} from 'node:fs/promises';
import {join, posix} from 'node:path';
import {before, test} from 'node:test';
import {promisify} from 'node:util';
import {build, sprite} from '../build.mjs';

const LIMIT_BYTES = 300 * 1024;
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
        for (const [, path] of source.matchAll(/(?:src|href)="(?!https:|#)([^"#]+)/g)) cited.push(path);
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
    for (const path of cited) assert.ok(names.includes(path), path);
});

test('todo script tem sintaxe válida', async () => {
    const scripts = files.filter(({name}) => name.endsWith('.js'));
    await Promise.all(scripts.map(({name}) => promisify(execFile)(process.execPath, ['--check', join(dist, name)])));
});

test('todo script é pedido junto com a página', async () => {
    const page = await text('index.html');
    for (const {name} of files.filter(file => file.name.endsWith('.js'))) assert.match(page, new RegExp(`(?:src|href)="${name}"`));
});

test('abrir a página baixa até 300 KB', () => {
    const total = files.filter(({name}) => !name.includes('LICENSE')).reduce((sum, {info}) => sum + info.size, 0);
    assert.ok(total <= LIMIT_BYTES, `${total} bytes`);
});

test('nada é pedido a servidor de terceiros', async () => {
    assert.doesNotMatch(await text('index.html'), /<(?:script|img|source)[^>]+src="https?:|<link(?![^>]+canonical)[^>]+href="https?:/);
    assert.doesNotMatch(await texts(/\.css$/), /url\(["']?https?:|@import/);
    assert.doesNotMatch(await texts(/\.js$/), /fetch\(|(?:from|import\() ?['"]https?:/);
});
