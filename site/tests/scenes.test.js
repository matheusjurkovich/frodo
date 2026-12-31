import assert from 'node:assert/strict';
import {test} from 'node:test';
import {sceneAt, scrollFor} from '../js/scenes.js';

test('antes do começo mostra a primeira cena e depois do fim a última', () => {
    assert.equal(sceneAt(-300, 1000, 11), 0);
    assert.equal(sceneAt(0, 1000, 11), 0);
    assert.equal(sceneAt(1000, 1000, 11), 10);
    assert.equal(sceneAt(5000, 1000, 11), 10);
});

test('rolar até uma cena mostra essa cena', () => {
    for (let scene = 0; scene < 11; scene++) assert.equal(sceneAt(scrollFor(scene, 7000, 11), 7000, 11), scene);
});

test('sem espaço para rolar fica na primeira cena', () => {
    assert.equal(sceneAt(0, 0, 11), 0);
});
