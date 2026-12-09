import {KIND_POLICIES} from '../pill/activity-kinds.const.js';
import type {Cover, CoverInput, TongueInput} from './island-cover.types.js';

export function pillCover({fullscreen, maximized, alwaysShowPill, kind, peeking}: CoverInput): Cover {
    const covered = fullscreen || (!alwaysShowPill && maximized);
    const breaks = kind === undefined ? 'never' : KIND_POLICIES[kind].breaksCover;
    const breaksThrough = breaks === 'always' || (breaks === 'outside-fullscreen' && !fullscreen);
    return {covered, pillWanted: !covered || breaksThrough || peeking};
}

export function tongueVisible({covered, fullscreen, open, pillVisible}: TongueInput): boolean {
    return covered && !fullscreen && !open && !pillVisible;
}
