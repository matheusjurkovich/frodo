import {batteryAlert} from './battery.js';
import type {BatteryAlertLevel, BatteryInfo} from './battery.types.js';

function run(readings: BatteryInfo[]): (readonly [string, string])[] {
    let level: BatteryAlertLevel = 'none';
    const notices: (readonly [string, string])[] = [];
    for (const reading of readings) {
        const alert = batteryAlert(level, reading);
        level = alert.level;
        if (alert.notice) notices.push(alert.notice);
    }
    return notices;
}

const on = (percent: number): BatteryInfo => ({percent, charging: false, full: false});

describe('batteryAlert', () => {
    it('avisa bateria fraca e depois crítica, uma vez cada', () => {
        expect(run([on(30), on(20), on(19), on(10), on(9)])).toEqual([
            ['Bateria fraca', '20% restantes.'],
            ['Bateria crítica', '10% restantes. Ligue na tomada agora.'],
        ]);
    });

    it('rearma depois de carregar', () => {
        expect(run([on(18), {percent: 19, charging: true, full: false}, on(19)]).length).toBe(2);
    });

    it('não volta a avisar fraca quando oscila entre fraca e crítica', () => {
        expect(run([on(10), on(11), on(10)])).toEqual([['Bateria crítica', '10% restantes. Ligue na tomada agora.']]);
    });

    it('avisa carga completa uma vez', () => {
        const full = {percent: 100, charging: false, full: true};
        expect(run([{percent: 99, charging: true, full: false}, {percent: 100, charging: true, full: false}, full, full])).toEqual([
            ['Bateria carregada', 'Pode tirar da tomada.'],
        ]);
    });
});
