import type {TabSpec} from './tab-bar.types.js';

export const TAB_SPECS: readonly TabSpec[] = [
    {id: 'general', icon: 'general'},
    {id: 'calendar', icon: 'calendar'},
    {id: 'workspaces', icon: 'workspaces'},
    {id: 'claude', icon: 'sparkle'},
    {id: 'github', icon: 'github'},
    {id: 'spotify', icon: 'spotify'},
    {id: 'notifications', icon: 'bell'},
    {id: 'performance', icon: 'performance'},
    {id: 'mixer', icon: 'volume'},
];

export const NAMED_TABS_MAX = 5;
