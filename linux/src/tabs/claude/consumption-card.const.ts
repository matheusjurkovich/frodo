import type {ConsumptionSummary, Period} from '../../shared/consumption.types.js';
import {formatTokens} from '../../shared/format.js';

export const ORDER: readonly Period[] = ['today', '7d', '30d'];

export const STATS: readonly {id: 'input' | 'output' | 'cacheRead' | 'sessions'; text: (summary: ConsumptionSummary) => string}[] = [
    {id: 'input', text: ({input}) => formatTokens(input)},
    {id: 'output', text: ({output}) => formatTokens(output)},
    {id: 'cacheRead', text: ({cacheRead}) => formatTokens(cacheRead)},
    {id: 'sessions', text: ({sessions}) => String(sessions)},
];
