import Clutter from 'gi://Clutter';
import St from 'gi://St';
import {Disposables} from '../../shared/disposables.js';
import {spawn} from '../../shared/shell-internals.js';
import {textButton} from '../../shared/ui/buttons.js';
import {frodoIcon} from '../../shared/ui/icons.js';
import {column, label} from '../../shared/ui/layout.js';
import {Bindings, group, line, numberOptions} from './settings-rows.js';
import type {SettingsSection} from './settings-rows.types.js';
import type {AgendaSectionDependencies} from './agenda-section.types.js';
import {t} from '../../shared/i18n/i18n.js';
import {MEETING_NOTICE_MINUTES} from '../../settings/schema-values.const.js';

export class AgendaSection implements SettingsSection {
    readonly actor = column('frodo-settings-section');
    readonly #disposables = new Disposables();

    constructor(deps: AgendaSectionDependencies) {
        const bindings = new Bindings(this.#disposables, deps.settings);
        const google = line(
            label(t.settings.agenda.googleCalendar, 'frodo-settings-text frodo-settings-line-strong'),
            t.settings.agenda.onlineAccounts,
            textButton(t.settings.agenda.openOnlineAccounts, () => {
                deps.close();
                spawn(['gnome-control-center', 'online-accounts']);
            }),
        );
        const icon = new St.Icon({gicon: frodoIcon('google'), icon_size: 18, x_expand: true, y_expand: true});
        icon.set({x_align: Clutter.ActorAlign.CENTER, y_align: Clutter.ActorAlign.CENTER});
        google.insert_child_at_index(
            new St.Bin({
                style_class: 'frodo-integration-icon frodo-integration-google',
                child: icon,
                y_align: Clutter.ActorAlign.CENTER,
            }),
            0,
        );
        this.actor.add_child(group(t.settings.account, [google]));
        this.actor.add_child(
            group(t.settings.agenda.meetings, [
                line(
                    t.settings.agenda.notice,
                    t.settings.agenda.noticeHint,
                    bindings.numbers(
                        numberOptions(MEETING_NOTICE_MINUTES, minutes =>
                            minutes === 0 ? t.settings.agenda.noNotice : t.format.minutes(minutes),
                        ),
                        'meetingNoticeMinutes',
                    ).actor,
                ),
            ]),
        );
    }

    destroy(): void {
        this.#disposables.dispose();
        this.actor.destroy();
    }
}
