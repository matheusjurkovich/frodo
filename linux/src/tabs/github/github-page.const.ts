import type {GitHubFilter} from './github-page.types.js';

export const FILTERS: readonly {id: GitHubFilter; label: string}[] = [
    {id: 'all', label: 'Todos'},
    {id: 'conflict', label: 'Conflito'},
    {id: 'changes', label: 'Alterações'},
    {id: 'ci', label: 'CI'},
    {id: 'review', label: 'Para revisar'},
];

export const TICK_SECONDS = 60;
