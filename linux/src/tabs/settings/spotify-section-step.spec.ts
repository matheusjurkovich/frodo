import {nextStep} from './spotify-section-step.js';

describe('próximo passo das configurações do Spotify', () => {
    it('sem Client ID, o destaque fica em salvar o Client ID', () => {
        expect(nextStep('no-client-id', 'missing')).toBe('client-id');
        expect(nextStep('no-client-id', 'ready')).toBe('client-id');
    });

    it('com o Client ID salvo e desconectado, o destaque vai para Conectar', () => {
        expect(nextStep('signed-out', 'missing')).toBe('account');
    });

    it('esperando o navegador, nenhum botão tem destaque', () => {
        expect(nextStep('connecting', 'missing')).toBeNull();
    });

    it('conectado, segue o player: instalar ou atualizar, salvar a chave, parear', () => {
        expect(nextStep('ready', 'missing')).toBe('player');
        expect(nextStep('ready', 'expired')).toBe('player');
        expect(nextStep('ready', 'no-key')).toBe('key');
        expect(nextStep('ready', 'unpaired')).toBe('player');
        expect(nextStep('error', 'no-key')).toBe('key');
    });

    it('com tudo pronto ou sem ação possível no player, nenhum botão tem destaque', () => {
        for (const player of ['ready', 'running', 'starting', 'pairing', 'installing', 'unsupported', 'crashed', 'failed'] as const)
            expect(nextStep('ready', player)).toBeNull();
    });
});
