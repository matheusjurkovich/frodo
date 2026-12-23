import Gio from 'gi://Gio';
import {isSymbolicIcon} from './symbolic-icon.js';

describe('ícone simbólico da notificação', () => {
    it('vale para arquivo e nome que terminam em -symbolic', () => {
        expect(isSymbolicIcon(Gio.FileIcon.new(Gio.File.new_for_path('/x/frodo-bell-symbolic.svg')))).toBeTrue();
        expect(isSymbolicIcon(Gio.ThemedIcon.new('dialog-information-symbolic'))).toBeTrue();
        expect(isSymbolicIcon(Gio.ThemedIcon.new_with_default_fallbacks('foo-bar-symbolic'))).toBeTrue();
    });

    it('não vale para ícone colorido, mesmo com reserva simbólica', () => {
        expect(isSymbolicIcon(Gio.FileIcon.new(Gio.File.new_for_path('/x-symbolic/foo.png')))).toBeFalse();
        expect(isSymbolicIcon(Gio.ThemedIcon.new('thunderbird'))).toBeFalse();
        expect(isSymbolicIcon(Gio.ThemedIcon.new_with_default_fallbacks('foo-bar'))).toBeFalse();
        expect(isSymbolicIcon(Gio.ThemedIcon.new_from_names(['slack', 'slack-symbolic']))).toBeFalse();
    });
});
