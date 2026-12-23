import {keepFocus} from './keep-focus.js';
import type {Focusable} from './keep-focus.types.js';

let focused: string | null = null;

const button = (name: string): Focusable => ({
    has_key_focus: () => focused === name,
    grab_key_focus: () => {
        focused = name;
    },
});

function rerender(before: string[][], after: string[][]): string | null {
    let shown = before;
    keepFocus(
        () => shown.map(group => group.map(button)),
        () => {
            shown = after;
            if (!after.flat().includes(focused ?? '')) focused = null;
        },
    );
    return focused;
}

describe('foco ao refazer uma lista', () => {
    it('vai para o botão que ficou no mesmo lugar', () => {
        focused = 'tirar 2';
        expect(
            rerender(
                [['tirar 1', 'tirar 2', 'tirar 3'], ['pôr 4']],
                [
                    ['tirar 1', 'tirar 3'],
                    ['pôr 2', 'pôr 4'],
                ],
            ),
        ).toBe('tirar 3');
        focused = 'pôr 4';
        expect(rerender([['tirar 1'], ['pôr 4', 'pôr 5']], [['tirar 1', 'tirar 4'], ['pôr 5']])).toBe('pôr 5');
    });

    it('sem botão naquele lugar, vai para o último da lista', () => {
        focused = 'tirar 3';
        expect(rerender([['tirar 1', 'tirar 2', 'tirar 3'], []], [['tirar 1', 'tirar 2'], ['pôr 3']])).toBe('tirar 2');
    });

    it('com a lista vazia, vai para o último botão das outras', () => {
        focused = 'pôr 3';
        expect(rerender([['tirar 1', 'tirar 2'], ['pôr 3']], [['tirar 1', 'tirar 2', 'tirar 3'], []])).toBe('tirar 3');
        focused = 'tirar 1';
        expect(rerender([['tirar 1', 'tirar 2'], []], [[], ['pôr 1']])).toBe('pôr 1');
    });

    it('sem foco na lista, não puxa o foco', () => {
        focused = 'outro';
        expect(rerender([['tirar 1'], []], [['tirar 1', 'tirar 2'], []])).toBeNull();
        focused = null;
        expect(rerender([['tirar 1'], []], [[], []])).toBeNull();
    });
});
