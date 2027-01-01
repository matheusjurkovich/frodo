# Monorepo with independent platforms, Linux defines the design

[Português](0001-monorepo-with-independent-platforms.pt-BR.md)

Linux (`linux/`, a GNOME Shell extension in TypeScript) and macOS (`macos/`, a Swift app) live in the same repository, but each has its own build, tests, version and tag (`linux-vX.Y.Z`, `macos-vX.Y.Z`) and neither imports from the other; what they have in common stays in `shared/` (hook and icons). Linux is the source of the design and of the behavior: macOS replicates rules, tokens and animations and diverges only where the system forces it to, which is why the `FrodoCore` specs are ported from the Linux specs with the same cases.

## Considered Options

- A single tag for both platforms: a fix only for the Mac would produce a new Linux version.
- Keeping the extension at the root and adding `macos/`: the repository would still be "the Linux repo".
- Code shared between the platforms: the languages and runtimes (GJS/St and SwiftUI/AppKit) have nothing to reuse beyond the shell hook.

## Consequences

Each domain rule exists twice (TypeScript and Swift) and can diverge. Parity is kept by ported specs and by parity specs in `docs/superpowers/specs/`, not by common code.
