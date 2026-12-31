import assert from 'node:assert/strict';
import {test} from 'node:test';
import {render} from '../build.mjs';
import {chooseLanguage, LANGUAGES} from '../i18n/languages.js';

const CODES = LANGUAGES.map(({code}) => code);

test('english comes first and lives at the root', () => {
    assert.deepEqual(CODES, ['en', 'pt', 'es', 'ja', 'de', 'fr', 'ko']);
    assert.deepEqual(
        LANGUAGES.map(({folder}) => folder),
        ['', 'pt/', 'es/', 'ja/', 'de/', 'fr/', 'ko/'],
    );
});

test('the first visit follows the first browser language frodo speaks', () => {
    assert.equal(chooseLanguage(null, ['it-IT', 'fr-CA', 'pt-BR'], CODES), 'fr');
    assert.equal(chooseLanguage(null, ['JA'], CODES), 'ja');
    assert.equal(chooseLanguage(null, ['fi', 'sv-SE'], CODES), 'en');
    assert.equal(chooseLanguage(null, [], CODES), 'en');
});

test('a saved choice wins over the browser, and an unknown one does not', () => {
    assert.equal(chooseLanguage('en', ['pt-BR'], CODES), 'en');
    assert.equal(chooseLanguage('xx', ['pt-BR'], CODES), 'pt');
});

test('a text can cite another one', () => {
    assert.equal(render('<b>{{a.b}}</b>', {a: {b: 'press {{app.deny}}'}, app: {deny: 'Deny'}}), '<b>press Deny</b>');
});

test('a missing or left over text stops the build with its name', () => {
    assert.throws(() => render('{{a.b}}', {a: {}}), /a\.b/);
    assert.throws(() => render('{{a.b}}', {a: {b: 'x', c: 'y'}}), /a\.c/);
});
