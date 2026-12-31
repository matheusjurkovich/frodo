import type {GitHubStatus} from '../../features/github/github-service.types.js';

export const ACCOUNT_TONE: Partial<Record<GitHubStatus, string>> = {ok: 'frodo-status-ok', 'bad-token': 'frodo-status-danger'};
