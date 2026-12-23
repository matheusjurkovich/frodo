import {deviceHeading} from './device-heading.js';

describe('deviceHeading', () => {
    it('com dispositivo ativo diz onde está tocando', () => {
        expect(deviceHeading('Celular', 'frodo', true)).toEqual({title: 'Tocando em', name: 'Celular'});
        expect(deviceHeading('frodo', 'frodo', true)).toEqual({title: 'Tocando em', name: 'Este computador (frodo)'});
    });

    it('sem dispositivo ativo e com o player pronto diz onde vai tocar', () => {
        expect(deviceHeading(null, 'frodo', true)).toEqual({title: 'Vai tocar em', name: 'Este computador (frodo)'});
    });

    it('sem dispositivo ativo e sem o player pede uma escolha', () => {
        expect(deviceHeading(null, 'frodo', false)).toEqual({title: 'Tocar em', name: 'Escolha um dispositivo'});
    });
});
