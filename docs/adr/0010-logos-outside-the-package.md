# On Linux, third-party logos stay out of the extension package

[Português](0010-logos-outside-the-package.pt-BR.md)

extensions.gnome.org rejects a package with a trademark used without the owner's permission. The extension zip carries only generic icons, and the Claude, Codex, Google and Spotify logos go in a `frodo-logos.zip` of the GitHub release, extracted to `~/.local/share/frodo/icons/`. `frodoIcon` uses the file from that folder when it exists and, without it, the generic one from `GENERIC_ICONS`.

## Considered Options

- **Two extension zips, one with logos:** both would have the same uuid, and an update coming from extensions.gnome.org would replace the one with logos by the generic one.
- **A button in the extension to download the logos:** it would bring back, through the interface, what the rule takes out of the package.

## Consequences

- The folder accepts any `frodo-<name>-symbolic.svg`, not only the logos.
- Whoever installs with `get.sh` or `install.sh` gets the logos without doing anything; whoever installs from extensions.gnome.org sees the generic ones.
- macOS does not change: the app keeps the logos from `shared/icons/`.
