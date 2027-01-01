# Assistant quotas come from wherever each CLI allows

[Português](0006-quotas-from-unofficial-sources.pt-BR.md)

No assistant publishes a stable quota API, so each one is read in its own way:

- **Claude:** the OAuth usage endpoint (`api.anthropic.com/api/oauth/usage`) with the credential Claude Code itself stores, per profile (configuration folder).
- **Codex:** the tail of the most recent rollout file that has `rate_limits`; a window that has already reset counts as 0%.
- **Gemini:** does not report a quota. Each response with tokens counts as one request against a daily limit chosen by the user, which resets at midnight Pacific time.

Each feature converts its own data to `Meter` (`claudeMeters`, `codexMeters`, `geminiMeters`).

## Consequences

A change in the endpoint or in the file format of any CLI breaks the reading without warning. The Gemini quota is an estimate, not the server's number.
