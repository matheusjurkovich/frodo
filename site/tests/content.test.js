import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {before, test} from 'node:test';
import {pages} from '../build.mjs';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const readme = await read('../../README.md');
let all;

before(async () => {
    all = await pages();
});

test('o comando de instalação é o mesmo do README', () => {
    const command = readme.match(/^curl .+get\.sh \| sh$/m)?.[0];
    assert.ok(command);
    for (const [path, page] of all) assert.equal(page.match(/<div class="run">\s*<code>\s*(.+?)\s*<\/code>/)?.[1], command, path);
});

test('o .dmg é o mesmo do README', () => {
    const dmg = readme.match(/https:\/\/\S+\/(Frodo-([\d.]+)\.dmg)/);
    assert.ok(dmg);
    for (const [path, page] of all) {
        assert.ok(page.includes(`href="${dmg[0]}"`), path);
        assert.ok(page.includes(`Frodo ${dmg[2]}`), path);
    }
});
