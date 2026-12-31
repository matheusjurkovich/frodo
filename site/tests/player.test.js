import assert from 'node:assert/strict';
import {test} from 'node:test';
import {clock, createPlayer} from '../js/player.js';

const TRACKS = [
    {title: 'Um', length: 100},
    {title: 'Dois', length: 200},
];

test('tempo aparece em minutos e segundos', () => {
    assert.equal(clock(163), '2:43');
    assert.equal(clock(5), '0:05');
});

test('anda enquanto toca e fica parado quando pausa', () => {
    const player = createPlayer(TRACKS);
    player.tick();
    assert.equal(player.at, 1);
    player.toggle();
    player.tick();
    assert.equal(player.at, 1);
});

test('no fim da faixa começa a próxima', () => {
    const player = createPlayer(TRACKS);
    for (let second = 0; second < 100; second++) player.tick();
    assert.equal(player.track.title, 'Dois');
    assert.equal(player.at, 0);
});

test('voltar da primeira faixa vai para a última', () => {
    const player = createPlayer(TRACKS);
    player.skip(-1);
    assert.equal(player.track.title, 'Dois');
    player.skip(1);
    assert.equal(player.track.title, 'Um');
});

test('trocar de faixa pausada volta a tocar do começo', () => {
    const player = createPlayer(TRACKS);
    player.tick();
    player.toggle();
    player.skip(1);
    assert.equal(player.playing, true);
    assert.equal(player.at, 0);
});
