import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import {GENERIC_ICONS} from './icons.const.js';
import type {FrodoIconName} from './icons.types.js';

let directory: string | null = null;
let customDirectory: string | null = null;

export function setIconsDirectory(path: string | null, customPath: string | null = null): void {
    directory = path;
    customDirectory = customPath;
}

function iconPath(folder: string, name: FrodoIconName): string {
    return GLib.build_filenamev([folder, `frodo-${name}-symbolic.svg`]);
}

export function frodoIcon(name: FrodoIconName): Gio.Icon {
    if (directory === null) return Gio.ThemedIcon.new('image-missing-symbolic');
    const custom = customDirectory === null ? null : iconPath(customDirectory, name);
    const path =
        custom !== null && GLib.file_test(custom, GLib.FileTest.IS_REGULAR) ? custom : iconPath(directory, GENERIC_ICONS[name] ?? name);
    return Gio.FileIcon.new(Gio.File.new_for_path(path));
}
