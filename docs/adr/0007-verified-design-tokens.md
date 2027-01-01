# DESIGN.md is the source of the tokens, checked by tests on both platforms

[Português](0007-verified-design-tokens.pt-BR.md)

Color, font size and radius exist only in the front matter of `DESIGN.md`, and that is what the tests check. On Linux, color appears only in `stylesheet.css` (Cairo drawing reads from the theme) and `tools/design-tokens.test.sh` rejects any value outside `DESIGN.md`; on macOS, only in `Theme.swift`, checked by `DesignTokensTests`. A new value goes into `DESIGN.md` first. The highlight is always the system accent.

With two UI implementations (ADR-0001), without a checked contract the platforms diverge silently.
