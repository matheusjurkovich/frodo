import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';

const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const page = await read('../index.html');
const readme = await read('../../README.md');

test('o comando de instalação é o mesmo do README', () => {
    const command = readme.match(/^curl .+get\.sh \| sh$/m)?.[0];
    assert.ok(command);
    const shown = page.match(/<div class="run">\s*<code>\s*(.+?)\s*<\/code>/)?.[1];
    assert.equal(shown, command);
});

test('o .dmg é o mesmo do README', () => {
    const dmg = readme.match(/https:\/\/\S+\/(Frodo-([\d.]+)\.dmg)/);
    assert.ok(dmg);
    assert.ok(page.includes(`href="${dmg[0]}"`));
    assert.ok(page.includes(`Frodo ${dmg[2]}`));
});
