import assert from 'node:assert/strict';
import {test} from 'node:test';
import {advance, CALM_SPRING, PILL_SPRING} from '../js/spring.js';

const FRAME = 1 / 60;

function run(spring, seconds = FRAME) {
    const body = {w: 100};
    const speed = {w: 0};
    const path = [];
    for (let frame = 0; frame < 600; frame++) {
        const moving = advance(body, speed, {w: 300}, spring, seconds);
        path.push(body.w);
        if (!moving) return {path, end: body.w};
    }
    return {path, end: null};
}

test('chega exatamente ao alvo e para', () => {
    assert.equal(run(PILL_SPRING).end, 300);
    assert.equal(run(CALM_SPRING).end, 300);
});

test('a pílula passa do alvo antes de assentar', () => {
    assert.ok(Math.max(...run(PILL_SPRING).path) > 302);
});

test('a ilha aberta nunca passa do alvo', () => {
    assert.ok(Math.max(...run(CALM_SPRING).path) <= 300);
});

test('voltar de uma aba parada retoma o movimento de onde ele estava', () => {
    const [first] = run(PILL_SPRING, 3600).path;
    assert.ok(first > 100 && first < 200, `${first}`);
});
