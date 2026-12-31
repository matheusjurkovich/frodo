import type Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import {frodoIcon, setIconsDirectory} from './icons.js';

function file(icon: Gio.Icon): string | null {
    return (icon as Gio.FileIcon).get_file().get_path();
}

describe('ícones do frodo', () => {
    let custom: string;

    beforeEach(() => {
        custom = GLib.dir_make_tmp('frodo-icons-XXXXXX');
    });

    afterEach(() => {
        setIconsDirectory(null);
        GLib.spawn_command_line_sync(`rm -rf ${GLib.shell_quote(custom)}`);
    });

    it('sem pasta do usuário, marca de terceiro vira ícone genérico e o resto fica igual', () => {
        setIconsDirectory('/ext/icons', `${custom}/nao-existe`);
        expect(file(frodoIcon('claude'))).toBe('/ext/icons/frodo-sparkle-symbolic.svg');
        expect(file(frodoIcon('codex'))).toBe('/ext/icons/frodo-terminal-symbolic.svg');
        expect(file(frodoIcon('spotify'))).toBe('/ext/icons/frodo-music-symbolic.svg');
        expect(file(frodoIcon('google'))).toBe('/ext/icons/frodo-calendar-symbolic.svg');
        expect(file(frodoIcon('bell'))).toBe('/ext/icons/frodo-bell-symbolic.svg');
    });

    it('ícone da pasta do usuário ganha do pacote, um a um', () => {
        GLib.file_set_contents(`${custom}/frodo-claude-symbolic.svg`, '<svg/>');
        GLib.file_set_contents(`${custom}/frodo-bell-symbolic.svg`, '<svg/>');
        setIconsDirectory('/ext/icons', custom);
        expect(file(frodoIcon('claude'))).toBe(`${custom}/frodo-claude-symbolic.svg`);
        expect(file(frodoIcon('bell'))).toBe(`${custom}/frodo-bell-symbolic.svg`);
        expect(file(frodoIcon('spotify'))).toBe('/ext/icons/frodo-music-symbolic.svg');
    });
});
