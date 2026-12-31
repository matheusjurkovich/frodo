import type {PowerActions} from '../shared/shell-internals.types.js';
import type {FrodoIconName} from '../shared/ui/icons.types.js';
import type {Catalog} from '../shared/i18n/catalog.types.js';

export interface Entry {
    readonly id: keyof Catalog['app']['power'];
    readonly icon: FrodoIconName;
    readonly danger: boolean;
    available(actions: PowerActions): boolean;
    activate(actions: PowerActions): void;
}
