# Product

[Português](PRODUCT.pt-BR.md)

<!-- impeccable:product-schema 1 -->

## Platform

web

A value from the Impeccable schema: Frodo draws its own visual language and follows neither HIG nor Material. In practice it is two independent native desktop apps: a GNOME Shell 50 extension (Wayland, TypeScript on GJS/St, running inside `gnome-shell`) in `linux/` and a macOS 14+ app (Swift, SwiftUI + AppKit) in `macos/`. Linux is the source of the design; macOS replicates tokens, sizes and animations and diverges only where the system forces it to. On both, the highlight color comes from the device theme (`-st-accent-color` on GNOME, `controlAccentColor` on macOS).

## Users

The author first: a dev who spends the day with Claude Code, Codex and Gemini CLI in the terminal, on a machine with little RAM, and wants to see and decide what these assistants ask for without switching windows. Decisions follow the author's own use. Then the public: other devs on GNOME 50 or macOS with the same workflow, who install with `get.sh`, from the releases or from extensions.gnome.org.

## Product Purpose

A dynamic island for the desktop: the pill at the top shows the time, battery, RAM and AI quotas and switches to whatever is going on (notification, permission request, AI session working, meeting, failure, music, volume, GitHub alert). Open, it becomes an island with tabs (General, Calendar, Workspaces, AI, Notifications, Performance, Mixer, GitHub, Spotify) and the settings. Success: it replaces the panel, Quick Settings and Claude usage extensions without weighing on RAM and without freezing the shell.

## Positioning

- **Light, with no extra process.** On Linux everything runs inside `gnome-shell`, with no Electron, WebView, resident Python or aggressive polling; it was born as an answer to Lydia, which costs hundreds of MB.
- **Only shows what asks for action.** A PR with a conflict, requested changes or failing CI; a failure with the button that solves it; a meeting with Join; a permission request with Deny and Allow once. What is only waiting stays out.
- **Everything inside the island.** Controls, tabs and settings with no separate window.

## Operating Context

- The pill competes for space with the work: it becomes a sliver with a maximized window, disappears in full screen and comes back only for a permission, a confirmation or the peek at the time.
- The pill states have a fixed priority and a queue with a `+N` chip; activities last 5 s at most, except a permission request, which stays until it is decided.
- Permission requests arrive through the hook in `shared/hooks/` (the same one for the three assistants) and are decided on the pill, on the AI tab or with the Super+Shift+Y / Super+Shift+N shortcuts.
- GitHub reads PRs through the GraphQL API with the `gh` token from the keyring or a personal token; the calendar comes from Evolution Data Server (Linux) or EventKit (macOS).

## Capabilities and Constraints

- Linux: UI in English, Portuguese, Spanish, Japanese, German, French and Korean, in the language of the computer or in the one chosen in the Settings; a computer in another language gets English. macOS: UI in Brazilian Portuguese only.
- Linux: GNOME Shell 50 on Wayland, nothing earlier; no npm dependencies at runtime; a network or read error never brings the extension down; everything is undone in `disable()`; internals isolated in `linux/src/shared/shell-internals.ts`.
- macOS: system limits documented in `macos/README.md` (notifications only from Claude Code, Mixer without volume per app, no Workspaces).
- Claude and GitHub tokens never in logs, GSettings or the UI.
- Respects "Animations" turned off in GNOME: everything switches instantly.
- Out of scope (decided): chat with agents, changing the wallpaper, other desktops.

## Brand Commitments

- Name Frodo; GPL-2.0-or-later license.
- Black, rounded island with a soft shadow; spring animations that follow the iPhone's Dynamic Island (growing out of the pill, cross-fade).
- The highlight follows the system accent; fixed colors only for brand and state (Claude, Codex, Gemini, models, ok, warning, danger).
- Voice: short sentences, direct verbs on buttons ("Allow once", "Reconnect account", "Join"), no jargon.

## Evidence on Hand

- Screenshots and demo generated with sample data: `linux/docs/*.png`, `linux/docs/demo.gif` (`npm run screenshots`).
- Specs and product decisions in `docs/superpowers/specs/`, in Portuguese.
- There are no testimonials, user numbers or published RAM benchmarks; do not make them up.

## Product Principles

1. Zero cost of presence: no feature justifies an extra process or noticeable RAM.
2. Interrupt only with an action: each pill state brings the button that solves it or disappears on its own.
3. Never bring the desktop down: a failure becomes a notice, not a crash.
4. A single home: if it belongs to Frodo, it lives on the island.
5. Linux defines, macOS follows within what the system allows.
