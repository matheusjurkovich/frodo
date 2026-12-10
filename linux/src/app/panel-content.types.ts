import type Clutter from 'gi://Clutter';
import type {SectionId} from '../tabs/settings/settings-page.types.js';
import type {TabId} from '../settings/schema-values.types.js';
import type {IslandHandle} from '../shared/island-handle.types.js';
import type {FrodoServices} from './services.types.js';

export type PanelView = {readonly kind: 'tab'; readonly tab: TabId} | {readonly kind: 'settings'; readonly section?: SectionId};

export interface PanelDependencies extends FrodoServices {
    readonly island: IslandHandle;
    readonly panel: Clutter.Actor;
}
