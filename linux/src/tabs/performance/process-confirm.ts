import {textButton} from '../../shared/ui/buttons.js';
import {label, row} from '../../shared/ui/layout.js';
import type {Component} from '../../shared/ui/lifecycle.types.js';
import type {ProcessConfirmActions} from './process-table.types.js';
import {t} from '../../shared/i18n/i18n.js';

export class ProcessConfirm implements Component {
    readonly actor = row('frodo-perf-confirm');

    constructor(name: string, actions: ProcessConfirmActions) {
        const question = label(t.performance.endQuestion(name), 'frodo-perf-confirm-text');
        question.x_expand = true;
        this.actor.add_child(question);
        this.actor.add_child(textButton(t.common.cancel, actions.cancel, 'ghost'));
        this.actor.add_child(textButton(t.performance.end, actions.confirm, 'danger-confirm'));
    }

    destroy(): void {
        this.actor.destroy();
    }
}
