export const SHARED_BIN_DIRECTORIES = new Set(['/bin', '/sbin', '/usr/bin', '/usr/sbin', '/usr/local/bin', '/usr/libexec', '/usr/lib']);
export const SCOPE_PATTERN = /^app-(?:(?:gnome|flatpak|kde|KDE)-)?(.+?)(?:@[^.]*)?(?:-\d+)?\.(?:scope|service)$/;
