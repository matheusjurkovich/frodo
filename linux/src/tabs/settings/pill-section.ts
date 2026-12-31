import Clutter from 'gi://Clutter';
import St from 'gi://St';
import {horizontalOf} from '../../settings/schema-values.js';
import {Disposables} from '../../shared/disposables.js';
import {card} from '../../shared/ui/card.js';
import {column, label, row, wrappedLabel} from '../../shared/ui/layout.js';
import {PeekGroup} from './peek-group.js';
import {PillItemsEditor} from './pill-items-editor.js';
import {showsItemOption} from './pill-items.js';
import {Bindings, line, options} from './settings-rows.js';
import {BATTERY_PERCENT_KEY} from './settings-rows.const.js';
import type {SettingsSection} from './settings-rows.types.js';
import {ALIGN_BY_SIDE, ROTATE_SECONDS} from './pill-section.const.js';
import type {PillSectionDependencies} from './pill-section.types.js';
import {t} from '../../shared/i18n/i18n.js';
import {CLOSED_MODES, PILL_AI_ACTIVITIES, PILL_MEDIA_MODES} from '../../settings/schema-values.const.js';

export class PillSection implements SettingsSection {
    readonly actor = column('frodo-settings-section');
    readonly #disposables = new Disposables();
    readonly #bindings: Bindings;

    constructor(deps: PillSectionDependencies) {
        this.#bindings = new Bindings(this.#disposables, deps.settings);
        const editor = this.#disposables.own(new PillItemsEditor({settings: deps.settings, overlay: deps.overlay}));
        this.actor.add_child(this.#pill(deps, editor));
        this.actor.add_child(this.#disposables.own(new PeekGroup(deps.settings)).actor);
    }

    #pill({settings, interfaceSettings, preview}: PillSectionDependencies, editor: PillItemsEditor): St.BoxLayout {
        const bindings = this.#bindings;
        const pill = card('frodo-settings-card');
        const hint = wrappedLabel('', 'frodo-settings-subtitle');
        const mode = line(t.settings.pill.mode, hint, bindings.choice(options(CLOSED_MODES, t.settings.pill.modes), 'closedMode'));
        mode.add_style_class_name('frodo-settings-line-flat');
        pill.add_child(mode);

        const frame = new St.Bin({style_class: 'frodo-pill frodo-pill-preview-pill', child: preview, y_align: Clutter.ActorAlign.CENTER});
        const strip = new St.Widget({style_class: 'frodo-pill-preview', layout_manager: new Clutter.BinLayout(), x_expand: true});
        strip.accessible_name = t.settings.pill.preview;
        strip.add_child(frame);
        pill.add_child(strip);
        bindings.add(() => {
            frame.x_align = ALIGN_BY_SIDE[horizontalOf(settings.pillPosition)];
        }, ['pill-position']);

        const switches = column('frodo-settings-card');
        const rotate = bindings.stepperLine(t.settings.pill.rotateEvery, ROTATE_SECONDS, t.format.seconds, 'rotateSeconds');
        rotate.add_style_class_name('frodo-settings-line-flat');
        switches.add_child(rotate);
        switches.add_child(
            bindings.toggleLine(
                t.settings.pill.batteryPercent,
                t.settings.pill.batteryPercentHint,
                {settings: interfaceSettings, key: BATTERY_PERCENT_KEY},
                true,
            ),
        );
        const ram = bindings.toggleLine(t.settings.pill.ramPercent, null, 'ramPercent', true);
        switches.add_child(ram);
        switches.add_child(bindings.toggleLine(t.settings.pill.alwaysShown, t.settings.pill.alwaysShownHint, 'alwaysShowPill', true));
        const activity = line(
            t.settings.pill.aiActivity,
            t.settings.pill.aiActivityHint,
            bindings.choice(options(PILL_AI_ACTIVITIES, t.settings.pill.aiActivities), 'pillAiActivity'),
        );
        activity.add_style_class_name('frodo-settings-line-flat');
        const media = line(
            t.settings.pill.media,
            t.settings.pill.mediaHint,
            bindings.choice(options(PILL_MEDIA_MODES, t.settings.pill.mediaModes), 'pillMedia'),
        );
        media.add_style_class_name('frodo-settings-line-flat');
        bindings.add(() => {
            hint.text = t.settings.pill.modeHints[settings.closedMode];
            rotate.visible = settings.closedMode === 'rotating';
            ram.visible = showsItemOption(settings.closedMode, settings.closedItems, 'ram');
            media.visible = showsItemOption(settings.closedMode, settings.closedItems, 'media');
        }, ['closed-mode', 'closed-items']);
        const columns = row('frodo-settings-columns');
        columns.layout_manager.homogeneous = true;
        columns.add_child(switches);
        columns.add_child(editor.actor);
        pill.add_child(columns);
        pill.add_child(editor.available);
        pill.add_child(activity);
        pill.add_child(media);
        const section = column('frodo-settings-group');
        section.add_child(label(t.settings.pill.modeAndItems, 'frodo-settings-group-title'));
        section.add_child(pill);
        return section;
    }

    destroy(): void {
        this.#disposables.dispose();
        this.actor.destroy();
    }
}
