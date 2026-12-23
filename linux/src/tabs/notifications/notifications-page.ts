import Clutter from 'gi://Clutter';
import St from 'gi://St';
import type * as MessageTray from 'resource:///org/gnome/shell/ui/messageTray.js';

import type {NotificationBridge} from '../../features/notifications/notification-bridge-service.js';
import {Disposables} from '../../shared/disposables.js';
import {textButton} from '../../shared/ui/buttons.js';
import {card} from '../../shared/ui/card.js';
import {column, label, row} from '../../shared/ui/layout.js';
import {whileMapped} from '../../shared/ui/lifecycle.js';
import type {Component} from '../../shared/ui/lifecycle.types.js';
import {frodoIcon} from '../../shared/ui/icons.js';
import {fadeIn, reveal, slideOut} from '../../shared/ui/motion.js';
import type {IslandHandle} from '../../shared/island-handle.types.js';
import {NotificationRow} from './notification-row.js';

export class NotificationsPage implements Component {
    readonly actor = card('frodo-notifications');
    readonly #bridge: NotificationBridge;
    readonly #island: IslandHandle;
    readonly #list = column('frodo-notification-list');
    readonly #scroll = new St.ScrollView({
        style_class: 'frodo-notification-scroll',
        hscrollbar_policy: St.PolicyType.NEVER,
        vscrollbar_policy: St.PolicyType.EXTERNAL,
        x_expand: true,
        child: this.#list,
    });
    readonly #empty = column('frodo-notifications-empty');
    readonly #emptyHint = label('', 'frodo-dim');
    readonly #doNotDisturb: St.Button;
    readonly #clear: St.Button;
    readonly #disposables = new Disposables();
    readonly #running = new Disposables();
    readonly #rows = new Map<MessageTray.Notification, NotificationRow>();
    #leaving = 0;

    constructor(bridge: NotificationBridge, island: IslandHandle) {
        this.#bridge = bridge;
        this.#island = island;
        this.#doNotDisturb = textButton(
            'Não perturbe',
            () => {
                bridge.doNotDisturb = !bridge.doNotDisturb;
            },
            'control',
            frodoIcon('bell-off'),
        );
        this.#clear = textButton('Limpar tudo', () => {
            bridge.clear();
        });

        const title = label('Notificações', 'frodo-notifications-title');
        title.x_expand = true;
        const header = row('frodo-notifications-header');
        for (const child of [title, this.#doNotDisturb, this.#clear]) header.add_child(child);
        this.#empty.add_child(new St.Icon({gicon: frodoIcon('bell'), style_class: 'frodo-empty-icon'}));
        this.#empty.add_child(label('Tudo em dia', 'frodo-empty-title'));
        this.#empty.add_child(this.#emptyHint);
        for (const child of this.#empty.get_children()) child.x_align = Clutter.ActorAlign.CENTER;
        this.actor.add_child(header);
        this.actor.add_child(this.#scroll);
        this.actor.add_child(this.#empty);

        this.#disposables.add(
            whileMapped(
                this.actor,
                () => {
                    this.#running.add(
                        bridge.on('changed', () => {
                            this.#render(true);
                        }),
                    );
                    this.#render(false);
                },
                () => {
                    this.#running.dispose();
                },
            ),
        );
    }

    #render(animate: boolean): void {
        const notifications = this.#bridge.list();
        for (const [notification, row] of [...this.#rows])
            if (!notifications.includes(notification)) {
                this.#rows.delete(notification);
                if (animate) this.#dismissRow(row);
                else row.destroy();
            }
        notifications.forEach((notification, index) => {
            let row = this.#rows.get(notification);
            const isNew = !row;
            if (!row) {
                row = new NotificationRow({
                    dismiss: () => {
                        this.#bridge.dismiss(notification);
                    },
                    open: () => {
                        this.#island.close();
                        this.#bridge.open(notification);
                    },
                });
                this.#rows.set(notification, row);
                this.#list.add_child(row.actor);
            }
            row.update(notification);
            this.#list.set_child_at_index(row.actor, index);
            if (isNew && animate) fadeIn(row.actor);
        });
        this.#syncEmpty();
    }

    #dismissRow(row: NotificationRow): void {
        row.actor.reactive = false;
        this.#leaving++;
        slideOut(row.actor, -1, () => {
            reveal(row.actor, false, () => {
                row.destroy();
                this.#leaving--;
                this.#syncEmpty();
            });
        });
    }

    #syncEmpty(): void {
        const quiet = this.#bridge.doNotDisturb;
        this.#doNotDisturb.checked = quiet;
        this.#emptyHint.text = quiet
            ? 'Não perturbe ligado: as novas só aparecem aqui.'
            : 'Novas notificações aparecem aqui e na ilha recolhida.';
        if (this.#leaving > 0) return;
        const any = this.#rows.size > 0;
        this.#scroll.visible = any;
        this.#clear.visible = any;
        this.#empty.visible = !any;
    }

    destroy(): void {
        this.#disposables.dispose();
        for (const row of this.#rows.values()) row.destroy();
        this.actor.destroy();
    }
}
