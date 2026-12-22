import type St from 'gi://St';
import {textButton} from '../../shared/ui/buttons.js';
import {row} from '../../shared/ui/layout.js';

export function confirmRow(question: St.Label, confirmText: string, onConfirm: () => void): St.BoxLayout {
    const box = row('frodo-perf-confirm');
    const close = (): void => {
        box.visible = false;
    };
    const confirm = (): void => {
        close();
        onConfirm();
    };
    question.x_expand = true;
    box.add_child(question);
    box.add_child(textButton('Cancelar', close, 'ghost'));
    box.add_child(textButton(confirmText, confirm, 'danger-confirm'));
    box.visible = false;
    return box;
}
