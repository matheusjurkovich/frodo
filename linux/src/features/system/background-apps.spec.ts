import {appScope, trayBusName} from './background-apps.js';

describe('background-apps', () => {
    it('tira o nome no barramento do item da bandeja', () => {
        expect(trayBusName(':1.44@/org/ayatana/NotificationItem/livepatch')).toBe(':1.44');
        expect(trayBusName(':1.129/StatusNotifierItem')).toBe(':1.129');
        expect(trayBusName('org.kde.StatusNotifierItem-12-1')).toBe('org.kde.StatusNotifierItem-12-1');
    });

    it('acha o app e a unidade pelo escopo do systemd', () => {
        const base = '0::/user.slice/user-1000.slice/user@1000.service/app.slice/';
        expect(appScope(`${base}app-com.anthropic.Claude-1511656.scope\n`)).toEqual({
            appId: 'com.anthropic.Claude',
            unit: 'app-com.anthropic.Claude-1511656.scope',
        });
        expect(appScope(`${base}app-gnome-update\\x2dnotifier-1507403.scope`)?.appId).toBe('update-notifier');
        expect(appScope(`${base}app-flatpak-org.openrgb.OpenRGB-4242.scope`)?.appId).toBe('org.openrgb.OpenRGB');
        expect(appScope(`${base}app-gnome-org.gnome.Nautilus@a1b2.service`)?.appId).toBe('org.gnome.Nautilus');
    });

    it('ignora processo fora de escopo de app', () => {
        expect(appScope('0::/user.slice/user-1000.slice/user@1000.service/session.slice/org.gnome.Shell@wayland.service')).toBeNull();
        expect(appScope('0::/user.slice/user-1000.slice/user@1000.service/app.slice/vte-spawn-1234.scope')).toBeNull();
        expect(appScope('')).toBeNull();
    });
});
