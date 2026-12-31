import type {TabId} from '../settings/schema-values.types.js';
import type {TabTarget} from '../shared/tab-target.types.js';
import type {FaultKind, FaultTone} from './fault.types.js';

export const FAULT_TONES: Record<FaultKind, FaultTone> = {
    github: 'danger',
    wifi: 'danger',
    hook: 'warn',
    agenda: 'warn',
};

export const FAULT_TABS: Record<FaultKind, TabId> = {
    github: 'github',
    wifi: 'general',
    hook: 'claude',
    agenda: 'calendar',
};

export const FAULT_TARGETS: Partial<Record<FaultKind, TabTarget>> = {
    wifi: 'wifi',
};
