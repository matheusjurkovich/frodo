import {PeekCycle} from './peek-cycle.js';
import type {PeekCycleDependencies} from './peek-cycle.types.js';
import {fakeTimers} from '../../tests/fixtures.js';
import type {FakeTimers} from '../../tests/fixtures.js';

describe('PeekCycle', () => {
    let timers: FakeTimers;
    let state: {active: boolean; everyMinutes: number; seconds: number; canStart: boolean};
    let events: string[];
    let cycle: PeekCycle;

    beforeEach(() => {
        timers = fakeTimers();
        jasmine.clock().install();
        jasmine.clock().mockDate(new Date(2026, 11, 10, 9, 7, 30));
        state = {active: true, everyMinutes: 10, seconds: 15, canStart: true};
        events = [];
        const dependencies: PeekCycleDependencies = {
            active: () => state.active,
            everyMinutes: () => state.everyMinutes,
            seconds: () => state.seconds,
            canStart: () => state.canStart,
            start: seconds => events.push(`start ${String(seconds)}`),
            end: () => events.push('end'),
        };
        cycle = new PeekCycle(dependencies);
    });

    afterEach(() => {
        cycle.destroy();
        jasmine.clock().uninstall();
    });

    it('inativa não arma a espiada', () => {
        state.active = false;
        cycle.sync();
        expect(timers.armed.size).toBe(0);
        expect(cycle.peeking).toBeFalse();
    });

    it('ativa arma para o próximo múltiplo do relógio', () => {
        cycle.sync();
        expect(timers.onceMs()).toEqual([150_000]);
    });

    it('no horário começa a espiada pelo tempo escolhido', () => {
        cycle.sync();
        timers.fire(150_000);
        expect(events).toEqual(['start 15']);
        expect(cycle.peeking).toBeTrue();
        expect([...timers.armed.values()].map(({ms}) => ms)).toEqual([15_000]);
    });

    it('no fim da espiada avisa e arma a próxima', () => {
        cycle.sync();
        timers.fire(150_000);
        jasmine.clock().mockDate(new Date(2026, 11, 10, 9, 10, 15));
        timers.fire(15_000);
        expect(events).toEqual(['start 15', 'end']);
        expect(cycle.peeking).toBeFalse();
        expect([...timers.armed.values()].map(({ms}) => ms)).toEqual([585_000]);
    });

    it('com a ilha aberta ou alerta na pílula adia para o próximo horário', () => {
        state.canStart = false;
        cycle.sync();
        jasmine.clock().mockDate(new Date(2026, 11, 10, 9, 10, 0));
        timers.fire(150_000);
        expect(events).toEqual([]);
        expect(cycle.peeking).toBeFalse();
        expect([...timers.armed.values()].map(({ms}) => ms)).toEqual([600_000]);
    });

    it('ao desativar cancela a espiada armada', () => {
        cycle.sync();
        state.active = false;
        cycle.sync();
        expect(timers.armed.size).toBe(0);
        expect(events).toEqual([]);
    });

    it('ao desativar no meio da espiada termina na hora', () => {
        cycle.sync();
        timers.fire(150_000);
        state.active = false;
        cycle.sync();
        expect(events).toEqual(['start 15', 'end']);
        expect(cycle.peeking).toBeFalse();
        expect(timers.armed.size).toBe(0);
    });

    it('sincronizar de novo não rearma o horário nem estica a espiada', () => {
        cycle.sync();
        jasmine.clock().mockDate(new Date(2026, 11, 10, 9, 8, 30));
        cycle.sync();
        expect(timers.onceMs()).toEqual([150_000]);
        timers.fire(150_000);
        cycle.sync();
        expect(timers.onceMs()).toEqual([150_000, 15_000]);
    });

    it('mudar as configurações refaz o horário da próxima', () => {
        cycle.sync();
        state.everyMinutes = 15;
        cycle.rearm();
        expect([...timers.armed.values()].map(({ms}) => ms)).toEqual([450_000]);
    });

    it('mudar as configurações no meio da espiada não a corta', () => {
        cycle.sync();
        timers.fire(150_000);
        state.everyMinutes = 15;
        cycle.rearm();
        expect(cycle.peeking).toBeTrue();
        expect([...timers.armed.values()].map(({ms}) => ms)).toEqual([15_000]);
    });
});
