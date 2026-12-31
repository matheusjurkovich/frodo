import Clutter from 'gi://Clutter';
import type {HorizontalPosition} from '../../settings/schema-values.types.js';

export const ROTATE_SECONDS = {min: 2, max: 30} as const;

export const ALIGN_BY_SIDE: Record<HorizontalPosition, Clutter.ActorAlign> = {
    left: Clutter.ActorAlign.START,
    center: Clutter.ActorAlign.CENTER,
    right: Clutter.ActorAlign.END,
};
