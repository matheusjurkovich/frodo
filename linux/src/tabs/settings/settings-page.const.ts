import type {FrodoIconName} from '../../shared/ui/icons.types.js';
import type {SectionId} from './settings-page.types.js';

export const SECTIONS: readonly {id: SectionId; icon: FrodoIconName}[] = [
    {id: 'general', icon: 'general'},
    {id: 'screen', icon: 'monitor'},
    {id: 'pill', icon: 'pill'},
    {id: 'tabs', icon: 'app-window'},
    {id: 'ai', icon: 'sparkle'},
    {id: 'github', icon: 'github'},
    {id: 'spotify', icon: 'spotify'},
    {id: 'agenda', icon: 'calendar'},
];
