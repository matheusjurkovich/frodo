import type St from 'gi://St';

export interface Item {
    readonly button: St.Button;
    readonly count: St.Label;
    readonly text: string;
}
