import type {Entry} from './power-menu.types.js';

export const ENTRIES: readonly Entry[] = [
    {
        id: 'suspend',
        icon: 'suspend',
        danger: false,
        available: actions => actions.canSuspend,
        activate: actions => {
            actions.activateSuspend();
        },
    },
    {
        id: 'logout',
        icon: 'logout',
        danger: false,
        available: actions => actions.canLogout,
        activate: actions => {
            actions.activateLogout();
        },
    },
    {
        id: 'restart',
        icon: 'restart',
        danger: false,
        available: actions => actions.canRestart,
        activate: actions => {
            actions.activateRestart();
        },
    },
    {
        id: 'powerOff',
        icon: 'power',
        danger: true,
        available: actions => actions.canPowerOff,
        activate: actions => {
            actions.activatePowerOff();
        },
    },
];
