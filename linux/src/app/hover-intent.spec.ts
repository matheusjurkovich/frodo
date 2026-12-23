import {HoverIntent} from './hover-intent.js';
import type {HoverIntentDependencies} from './hover-intent.types.js';
import type {OpenReason} from './island.types.js';
import {fakeTimers} from '../../tests/fixtures.js';
import type {FakeTimers} from '../../tests/fixtures.js';

describe('HoverIntent', () => {
    let timers: FakeTimers;
    let state: {
        open: boolean;
        openedBy: OpenReason | null;
        covered: boolean;
        hasAction: boolean;
        openOnHover: boolean;
        autoClose: boolean;
        panelHovered: boolean;
        keyboardInside: boolean;
    };
    let events: string[];
    let intent: HoverIntent;

    function armedMs(): number[] {
        return [...timers.armed.values()].map(({ms}) => ms);
    }

    function opened(reason: OpenReason): void {
        state.open = true;
        state.openedBy = reason;
    }

    beforeEach(() => {
        timers = fakeTimers();
        state = {
            open: false,
            openedBy: null,
            covered: false,
            hasAction: false,
            openOnHover: true,
            autoClose: false,
            panelHovered: false,
            keyboardInside: false,
        };
        events = [];
        const dependencies: HoverIntentDependencies = {
            isOpen: () => state.open,
            openedBy: () => state.openedBy,
            covered: () => state.covered,
            hasAction: () => state.hasAction,
            openOnHover: () => state.openOnHover,
            autoClose: () => state.autoClose,
            panelHovered: () => state.panelHovered,
            keyboardInside: () => state.keyboardInside,
            open: reason => {
                events.push(`open ${reason}`);
                opened(reason);
            },
            close: () => {
                events.push('close');
                state.open = false;
            },
        };
        intent = new HoverIntent(dependencies);
    });

    afterEach(() => {
        intent.destroy();
    });

    describe('pílula', () => {
        it('ponteiro sobre a pílula abre por hover depois de 150 ms', () => {
            intent.pillHover(true);
            expect(armedMs()).toEqual([150]);
            expect(events).toEqual([]);
            timers.fire(150);
            expect(events).toEqual(['open hover']);
        });

        it('sair da pílula antes do atraso não abre', () => {
            intent.pillHover(true);
            intent.pillHover(false);
            expect(timers.armed.size).toBe(0);
        });

        it('atividade com botão não abre por hover', () => {
            state.hasAction = true;
            intent.pillHover(true);
            expect(timers.armed.size).toBe(0);
        });

        it('abrir com hover desligado não arma nada', () => {
            state.openOnHover = false;
            intent.pillHover(true);
            expect(timers.armed.size).toBe(0);
        });

        it('com a ilha aberta o hover da pílula não mexe no atraso', () => {
            intent.pillHover(true);
            state.open = true;
            intent.pillHover(false);
            expect(armedMs()).toEqual([150]);
        });
    });

    describe('lingueta', () => {
        it('ponteiro sobre a lingueta abre por hover mesmo com botão na pílula', () => {
            state.hasAction = true;
            intent.tongueHover(true);
            timers.fire(150);
            expect(events).toEqual(['open hover']);
        });

        it('sair da lingueta cancela', () => {
            intent.tongueHover(true);
            intent.tongueHover(false);
            expect(timers.armed.size).toBe(0);
        });

        it('com hover desligado a lingueta não abre', () => {
            state.openOnHover = false;
            intent.tongueHover(true);
            expect(timers.armed.size).toBe(0);
        });
    });

    describe('borda de cima', () => {
        it('encostar na borda abre na hora e fecha em 1,5 s se o ponteiro não chegou na ilha', () => {
            intent.edgeHit();
            expect(events).toEqual(['open hover']);
            expect(armedMs()).toEqual([1500]);
            timers.fire(1500);
            expect(events).toEqual(['open hover', 'close']);
        });

        it('ponteiro na ilha segura a abertura pela borda', () => {
            intent.edgeHit();
            state.panelHovered = true;
            timers.fire(1500);
            expect(events).toEqual(['open hover']);
        });

        it('menu aberto segura a abertura pela borda', () => {
            intent.edgeHit();
            intent.hold();
            expect(timers.armed.size).toBe(0);
            expect(events).toEqual(['open hover']);
        });

        it('não abre pela borda aberta, coberta, com botão ou com hover desligado', () => {
            for (const change of [
                (): void => {
                    state.open = true;
                },
                (): void => {
                    state.covered = true;
                },
                (): void => {
                    state.hasAction = true;
                },
                (): void => {
                    state.openOnHover = false;
                },
            ]) {
                state = {...state, open: false, covered: false, hasAction: false, openOnHover: true};
                change();
                intent.edgeHit();
            }
            expect(events).toEqual([]);
            expect(timers.armed.size).toBe(0);
        });
    });

    describe('ilha aberta', () => {
        it('fechada, o painel não arma nada', () => {
            intent.syncPanel();
            expect(timers.armed.size).toBe(0);
        });

        it('aberta por hover fecha 300 ms depois de o ponteiro sair', () => {
            opened('hover');
            intent.syncPanel();
            expect(armedMs()).toEqual([300]);
            timers.fire(300);
            expect(events).toEqual(['close']);
        });

        it('ponteiro de volta à ilha cancela o fechar', () => {
            opened('hover');
            intent.syncPanel();
            state.panelHovered = true;
            intent.syncPanel();
            expect(timers.armed.size).toBe(0);
        });

        it('aberta por clique fica aberta sem fechar sozinha', () => {
            opened('click');
            intent.syncPanel();
            expect(timers.armed.size).toBe(0);
        });

        it('aberta por clique com fechar sozinha fecha em 5 s', () => {
            state.autoClose = true;
            opened('key');
            intent.syncPanel();
            expect(armedMs()).toEqual([5000]);
            timers.fire(5000);
            expect(events).toEqual(['close']);
        });

        it('foco do teclado num controle segura a ilha aberta por atalho e volta a contar quando sai', () => {
            opened('key');
            state.autoClose = true;
            state.keyboardInside = true;
            intent.syncPanel();
            expect(timers.armed.size).toBe(0);
            state.keyboardInside = false;
            intent.syncPanel();
            expect(armedMs()).toEqual([5000]);
        });

        it('foco do teclado não segura a ilha aberta por hover', () => {
            opened('hover');
            state.keyboardInside = true;
            intent.syncPanel();
            expect(armedMs()).toEqual([300]);
        });

        it('menu aberto segura a ilha e soltar volta a contar', () => {
            opened('hover');
            const release = intent.hold();
            expect(timers.armed.size).toBe(0);
            release();
            expect(armedMs()).toEqual([300]);
        });

        it('soltar duas vezes conta uma', () => {
            opened('hover');
            const first = intent.hold();
            const second = intent.hold();
            first();
            first();
            expect(timers.armed.size).toBe(0);
            second();
            expect(armedMs()).toEqual([300]);
        });
    });

    describe('cancelar', () => {
        it('cancelOpen para só o abrir', () => {
            intent.pillHover(true);
            opened('hover');
            intent.syncPanel();
            intent.cancelOpen();
            expect(armedMs()).toEqual([300]);
        });

        it('cancel para o abrir e o fechar', () => {
            intent.pillHover(true);
            opened('hover');
            intent.syncPanel();
            intent.cancel();
            expect(timers.armed.size).toBe(0);
        });
    });
});
