import {appScope, appSliceDirectory, processNames, sameExecutable, trayBusName} from './background-apps.js';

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

    it('junta o nome do processo e o do executável, sem repetir', () => {
        expect(processNames('ChatGPT\n', '/usr/lib/chatgpt/ChatGPT')).toEqual(['ChatGPT']);
        expect(processNames('blueman-tray\n', '/usr/bin/python3.13')).toEqual(['blueman-tray', 'python3.13']);
        expect(processNames('', '')).toEqual([]);
    });

    it('acha a pasta app.slice do usuário a partir do cgroup do shell', () => {
        expect(appSliceDirectory('0::/user.slice/user-1000.slice/user@1000.service/session.slice/org.gnome.Shell@wayland.service\n')).toBe(
            '/sys/fs/cgroup/user.slice/user-1000.slice/user@1000.service/app.slice',
        );
        expect(appSliceDirectory('0::/system.slice/gdm.scope')).toBeNull();
        expect(appSliceDirectory('')).toBeNull();
    });

    it('reconhece o executável do app pelo caminho real ou pelo nome', () => {
        expect(
            sameExecutable('/usr/lib/claude-desktop/claude-desktop', '/usr/lib/claude-desktop/claude-desktop', 'claude-desktop'),
        ).toBeTrue();
        expect(sameExecutable('/usr/bin/resources', null, 'resources')).toBeTrue();
        expect(sameExecutable('/usr/bin/ssh-agent', '/usr/lib/claude-desktop/claude-desktop', 'claude-desktop')).toBeFalse();
        expect(sameExecutable('', null, 'resources')).toBeFalse();
    });

    it('aceita binário na mesma pasta do lançador do app, menos em pasta comum', () => {
        expect(sameExecutable('/opt/google/chrome/chrome', '/opt/google/chrome/google-chrome', '/usr/bin/google-chrome-stable')).toBeTrue();
        expect(sameExecutable('/usr/lib/chatgpt/ChatGPT', '/usr/lib/chatgpt/codex-launcher', 'chatgpt')).toBeTrue();
        expect(sameExecutable('/usr/bin/ssh-agent', '/usr/bin/resources', 'resources')).toBeFalse();
    });
});
