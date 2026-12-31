import type {PillPosition} from '../../settings/schema-values.types.js';

export const POSITION_GRID: readonly (readonly (PillPosition | null)[])[] = [
    ['left', 'center', 'right'],
    ['middle-left', null, 'middle-right'],
    ['bottom-left', 'bottom-center', 'bottom-right'],
];
