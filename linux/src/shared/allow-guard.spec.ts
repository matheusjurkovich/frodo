import {AllowGuard} from './allow-guard.js';

describe('AllowGuard', () => {
    const settled = (): AllowGuard => {
        const guard = new AllowGuard();
        guard.place('a:1|b:2', 0);
        return guard;
    };

    it('bloqueia dentro dos 600 ms após a abertura pelo hover', () => {
        expect(settled().blocked(1000, 1599)).toBeTrue();
        expect(settled().blocked(1000, 1600)).toBeFalse();
    });

    it('libera quando a ilha não abriu pelo hover', () => {
        expect(settled().blocked(null, 1001)).toBeFalse();
    });

    it('bloqueia o pedido que acabou de aparecer com a ilha já aberta', () => {
        const guard = settled();
        guard.place('a:1|b:2|c:3', 5000);
        expect(guard.blocked(null, 5599)).toBeTrue();
        expect(guard.blocked(1000, 5599)).toBeTrue();
        expect(guard.blocked(null, 5600)).toBeFalse();
    });

    it('bloqueia o pedido antigo que sobe para o lugar do que foi decidido', () => {
        const guard = settled();
        guard.place('b:2|a:', 5000);
        expect(guard.blocked(null, 5100)).toBeTrue();
        expect(guard.blocked(null, 5600)).toBeFalse();
    });

    it('bloqueia o pedido que volta a ficar à vista, como ao fechar a ilha', () => {
        const guard = settled();
        guard.rearm(5000);
        expect(guard.blocked(null, 5599)).toBeTrue();
        expect(guard.blocked(null, 5600)).toBeFalse();
    });

    it('nova leitura sem mudança de lugar não renova a trava', () => {
        const guard = settled();
        guard.place('a:1|b:2', 5000);
        expect(guard.blocked(null, 5001)).toBeFalse();
    });
});
