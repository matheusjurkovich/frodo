# Layers by domain, with the boundaries enforced by lint

[Português](0003-domain-layers-enforced-by-lint.pt-BR.md)

On Linux the code is grouped by domain, not by technical type, and imports only go down: `app → pill, tabs → features → settings → shared`. Inside `features/<domain>/`, the pure rule (`<subject>.ts`, testable in `gjs` without the shell) is separate from the service (`<subject>-service.ts`, `<subject>-client.ts`), the only one allowed to import `gi://` or `resource://`. A feature does not import another feature, a tab does not import another tab, and a tab talks to the island only through `IslandHandle`. The GNOME Shell private API lives only in `shared/shell-internals.ts`. All of this is checked by ESLint (`no-restricted-imports`), not by convention.

On macOS the same rule is enforced by the SwiftPM targets: `Frodo → FrodoPlatform → FrodoCore`, with `FrodoCore` on Foundation only.

## Considered Options

- Folders by technical type (`core/`, `services/`, `ui/`), the previous layout: a subject such as "media" lived in three folders with files of the same name.
- Import aliases: `tsc` does not rewrite `paths` and GJS loads the literal path, so imports stay relative and end in `.js`.

## Consequences

What two features have in common moves up to `shared/` (for example `Meter`, `ConsumptionSource`, `AiProvider`), even when the name belongs to a domain. The pill combines several features, so it is a screen layer, next to the tabs.
