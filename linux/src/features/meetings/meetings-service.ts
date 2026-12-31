import Gio from 'gi://Gio';
import {MeetLinkClient} from './meet-link-client.js';
import {nextMeeting} from './meetings.js';
import type {Meeting} from './meetings.types.js';
import {calendarEventSource} from '../../shared/shell-internals.js';
import {Emitter} from '../../shared/emitter.js';
import {Disposables} from '../../shared/disposables.js';
import {Timer} from '../../shared/timer.js';
import type {FrodoSettings} from '../../settings/frodo-settings.js';
import {CHECK_SECONDS} from './meetings-service.const.js';

export class UpcomingMeeting extends Emitter<{changed: []}> {
    readonly #source = calendarEventSource();
    readonly #sourceId: number | null;
    readonly #disposables = new Disposables();
    readonly #timer = this.#disposables.own(new Timer());
    readonly #settings: FrodoSettings;
    readonly #disposeSettings: () => void;
    readonly #links: Pick<MeetLinkClient, 'find' | 'destroy'>;
    readonly #cancellable = new Gio.Cancellable();
    #next: Meeting | null = null;

    constructor(settings: FrodoSettings, links: Pick<MeetLinkClient, 'find' | 'destroy'> = new MeetLinkClient()) {
        super();
        this.#settings = settings;
        this.#links = links;
        this.#disposeSettings = settings.onChanged('meeting-notice-minutes', () => {
            this.#refresh();
        });
        this.#sourceId =
            this.#source?.connect('changed', () => {
                this.#refresh();
            }) ?? null;
        if (!this.#source) return;
        this.#next = this.#find();
        this.#lookUpLink();
        this.#timer.every(CHECK_SECONDS, () => {
            this.#refresh();
        });
    }

    get next(): Meeting | null {
        return this.#next;
    }

    #find(): Meeting | null {
        if (!this.#source) return null;
        const lead = this.#settings.meetingNoticeMinutes * 60e3;
        if (lead <= 0) return null;
        const now = Date.now();
        return nextMeeting(this.#source.getEvents(new Date(now), new Date(now + lead)), now, lead);
    }

    #refresh(): void {
        const next = this.#find();
        if (next?.title === this.#next?.title && next?.startsAt === this.#next?.startsAt) return;
        this.#next = next;
        this.emit('changed');
        this.#lookUpLink();
    }

    #lookUpLink(): void {
        const meeting = this.#next;
        if (!meeting) return;
        void this.#links.find(meeting.title, meeting.startsAt).then(url => {
            if (this.#cancellable.is_cancelled() || url === null || this.#next !== meeting) return;
            this.#next = {...meeting, url};
            this.emit('changed');
        });
    }

    destroy(): void {
        this.#cancellable.cancel();
        this.#links.destroy();
        this.#disposeSettings();
        this.#disposables.dispose();
        if (this.#source && this.#sourceId !== null) this.#source.disconnect(this.#sourceId);
        this.clearListeners();
    }
}
