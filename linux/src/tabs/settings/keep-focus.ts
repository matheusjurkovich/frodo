import type {Focusable} from './keep-focus.types.js';

export function keepFocus(groups: () => readonly (readonly Focusable[])[], render: () => void): void {
    const before = groups().map(group => group.findIndex(item => item.has_key_focus()));
    render();
    const focused = before.findIndex(index => index >= 0);
    const index = before[focused];
    if (index === undefined) return;
    const after = groups();
    const group = after[focused] ?? [];
    (group[index] ?? group.at(-1) ?? after.flat().at(-1))?.grab_key_focus();
}
