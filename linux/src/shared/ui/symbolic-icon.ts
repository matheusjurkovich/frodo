import Gio from 'gi://Gio';

export function isSymbolicIcon(icon: Gio.Icon): boolean {
    const name = icon instanceof Gio.ThemedIcon ? icon.get_names()[0] : icon.to_string();
    return /-symbolic(\.svg)?$/.test(name ?? '');
}
