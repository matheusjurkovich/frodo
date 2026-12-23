import type {OpenReason} from './island.types.js';

export interface HoverIntentDependencies {
    isOpen(): boolean;
    openedBy(): OpenReason | null;
    covered(): boolean;
    hasAction(): boolean;
    openOnHover(): boolean;
    autoClose(): boolean;
    panelHovered(): boolean;
    keyboardInside(): boolean;
    open(reason: OpenReason): void;
    close(): void;
}
