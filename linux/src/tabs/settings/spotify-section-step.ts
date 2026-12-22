import type {SoloistStatus} from '../../features/spotify/soloist-service.types.js';
import type {SpotifyStatus} from '../../features/spotify/spotify-service.types.js';
import type {SpotifyStep} from './spotify-section-step.types.js';

export function nextStep(account: SpotifyStatus, player: SoloistStatus): SpotifyStep | null {
    if (account === 'no-client-id') return 'client-id';
    if (account === 'signed-out') return 'account';
    if (account === 'connecting') return null;
    if (player === 'no-key') return 'key';
    return player === 'missing' || player === 'expired' || player === 'unpaired' ? 'player' : null;
}
