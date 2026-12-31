import type St from 'gi://St';

export type NativePart = 'text' | 'name';

export type LabelTranslate = (shown: string, actor: St.Widget, part: NativePart) => string | null;
