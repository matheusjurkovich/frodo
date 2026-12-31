import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Soup from 'gi://Soup?version=3.0';
import St from 'gi://St';
import {dgettext} from 'gettext';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

function find(test, actor = global.stage, mapped = true) {
    if ((actor.mapped || !mapped) && test(actor)) return actor;
    for (const child of actor.get_children()) {
        const found = find(test, child, mapped);
        if (found) return found;
    }
    return null;
}

const byClass = name => actor => actor.has_style_class_name?.(name);
const byName = name => actor => actor.accessible_name === name || actor.accessible_name?.startsWith(`${name}, `);

const newMessage = Soup.Message.new;
const newFile = Gio.File.new_for_path;
let i18n = null;

export default class Probe {
    enable() {
        const fakeApi = GLib.getenv('FAKE_API');
        const fakeMeminfo = GLib.getenv('FAKE_MEMINFO');
        Soup.Message.new = (method, url) =>
            newMessage.call(Soup.Message, method, url.replace(/^https:\/\/api\.anthropic\.com(?=\/)/, fakeApi));
        Gio.File.new_for_path = path => newFile.call(Gio.File, path === '/proc/meminfo' ? fakeMeminfo : path);
        global.context.unsafe_mode = true;
        const pointer = global.stage
            .get_context()
            .get_backend()
            .get_default_seat()
            .create_virtual_device(Clutter.InputDeviceType.POINTER_DEVICE);
        const move = (x, y) => {
            pointer.notify_absolute_motion(GLib.get_monotonic_time(), x, y);
        };
        globalThis.probe = {
            get t() {
                return i18n.t;
            },
            loadTexts: async id => {
                i18n = await import(Main.extensionManager.lookup(id).dir.resolve_relative_path('shared/i18n/i18n.js').get_uri());
            },
            away: () => {
                move(1000, 700);
            },
            hover: name => {
                const actor = find(byClass(name));
                const [x, y] = actor.get_transformed_position();
                move(x + actor.width / 2, y + actor.height / 2);
            },
            press: name => {
                find(byName(name)).emit('clicked', 1);
            },
            box: (name, margin) => {
                const actor = find(byClass(name));
                const [x, y] = actor.get_transformed_position();
                const top = Math.max(Math.round(y) - margin, Main.panel.height);
                return [
                    Math.round(x) - margin,
                    top,
                    Math.round(actor.width) + 2 * margin,
                    Math.round(y + actor.height) + margin - top,
                ].join(' ');
            },
            maskWifi: name => {
                const toggle = find(actor => actor.has_style_class_name?.('quick-toggle') && actor.title === 'Wi-Fi', global.stage, false);
                if (toggle) toggle.subtitle = name;
            },
            showAllTabs: id => {
                Main.extensionManager.lookup(id).stateObj.getSettings().set_strv('hidden-tabs', []);
            },
            speak: (id, language) => {
                Main.extensionManager.lookup(id).stateObj.getSettings().set_string('language', language);
            },
            openTab: id => {
                find(byClass(`frodo-tab-${id}`)).emit('clicked', 1);
            },
            shows: name => find(byClass(name)) !== null,
            keepsEventName: () => {
                const {_eventsList: list} = Main.panel.statusArea.dateMenu._eventsItem;
                const [name, placeholder] = ['Today', 'No Events'].map(text => dgettext('gnome-shell', text));
                const event = new St.Label({text: name, style_class: 'event-summary'});
                const empty = new St.Label({text: placeholder, style_class: 'event-placeholder'});
                for (const label of [event, empty]) list.add_child(label);
                const kept = event.text === name && empty.text !== placeholder;
                for (const label of [event, empty]) label.destroy();
                return kept;
            },
            clearNotifications: () => {
                for (const source of Main.messageTray.getSources()) source.destroy();
            },
        };
    }

    disable() {
        Soup.Message.new = newMessage;
        Gio.File.new_for_path = newFile;
        delete globalThis.probe;
    }
}
