import type {BatteryInfo} from './battery.types.js';
import {BatteryAlert} from './battery-alert-service.js';
import type {SystemStateEvents} from './system-state-service.types.js';
import {Emitter} from '../../shared/emitter.js';
import {notifications} from '../../../tests/shell/main.js';

class FakeState extends Emitter<SystemStateEvents> {
    battery: BatteryInfo | null = null;

    read(battery: BatteryInfo | null): void {
        this.battery = battery;
        this.emit('battery');
    }
}

describe('BatteryAlert', () => {
    let state: FakeState;
    let alert: BatteryAlert | null = null;

    beforeEach(() => {
        notifications.length = 0;
        state = new FakeState();
    });

    afterEach(() => {
        alert?.destroy();
        alert = null;
    });

    it('não avisa carga completa na primeira leitura, mas avisa bateria fraca', () => {
        state.battery = {percent: 100, charging: false, full: true, plugged: true};
        alert = new BatteryAlert(state);
        expect(notifications).toEqual([]);
        state.read({percent: 15, charging: false, full: false, plugged: false});
        expect(notifications).toEqual([['Bateria fraca', '15% restantes.']]);
    });

    it('avisa bateria fraca já na primeira leitura', () => {
        state.battery = {percent: 8, charging: false, full: false, plugged: false};
        alert = new BatteryAlert(state);
        expect(notifications).toEqual([['Bateria crítica', '8% restantes. Ligue na tomada agora.']]);
    });

    it('sem bateria não avisa nada', () => {
        alert = new BatteryAlert(state);
        state.read(null);
        expect(notifications).toEqual([]);
    });

    it('entrando na sessão na tomada perto do limite de carga não avisa carregada', () => {
        state.battery = {percent: 96, charging: true, full: false, plugged: true};
        alert = new BatteryAlert(state);
        state.read({percent: 97, charging: false, full: true, plugged: true});
        expect(notifications).toEqual([]);
    });

    it('entrando na sessão na tomada com pouca carga avisa quando enche', () => {
        state.battery = {percent: 40, charging: true, full: false, plugged: true};
        alert = new BatteryAlert(state);
        state.read({percent: 100, charging: false, full: true, plugged: true});
        expect(notifications).toEqual([['Bateria carregada', 'Pode tirar da tomada.']]);
    });
});
