# CLAUDE.md — frodo

Monorepo guide for Claude Code. Each platform has its own guide; read the one for the folder you are going to change.

## Layout

| Path                 | Role                                                                                          |
| -------------------- | --------------------------------------------------------------------------------------------- |
| `linux/`             | GNOME Shell 50 extension in TypeScript. Guide: `linux/CLAUDE.md`                              |
| `macos/`             | macOS app in Swift. Guide: `macos/CLAUDE.md`                                                  |
| `shared/`            | Claude Code hook (`hooks/`) and icons (`icons/`), used by both                                |
| `site/`              | Landing page in HTML, CSS and JavaScript with no dependencies, published on GitHub Pages      |
| `docs/superpowers/`  | Specs (`specs/`) and plans (`plans/`) of large changes, prefixed with the date, in Portuguese |
| `.github/workflows/` | `ci-<platform>.yml`, `release-please.yml` (Linux), `release-macos.yml` and `site.yml`         |
| `GLOSSARY.md`        | Domain vocabulary and open ambiguities                                                        |
| `docs/adr/`          | Architecture decisions (ADRs)                                                                 |
| `DESIGN.md`          | Design system: tokens (color, font, radius, spacing) and screen components                    |
| `PRODUCT.md`         | Product: who it is for, positioning, limits and principles                                    |
| `LICENSE`            | GPL-2.0-or-later                                                                              |

## Monorepo rules

- Each platform is independent: its own build, tests, version and tag. Nothing in `linux/` or `macos/` imports from the other; what they have in common stays in `shared/`.
- Release tags per platform: `linux-vX.Y.Z` and `macos-vX.Y.Z`. On Linux, release-please opens the release PR from the commits, and merging it creates the tag, the release and the zip (`linux/CLAUDE.md`, Release section). On macOS, the tag is manual and `release-macos.yml` runs on it.
- The platform CI workflows (`ci-<platform>.yml`) filter by `paths`: each one runs only when its platform folder, `shared/`, the workflow itself or a doc that its checks read changes. Those docs are the paired docs for `ci-linux.yml` and `DESIGN.md` for `ci-macos.yml`. `site.yml` has its own list, which includes the root READMEs and `linux/src/shared/i18n/`.
- A large change starts with a spec and a plan in `docs/superpowers/`.
- Visuals follow `DESIGN.md`: the canvas, `linux/stylesheet.css` and macOS use only its tokens. A new value goes there first; `linux/tools/design-tokens.test.sh` (in `npm run check`) rejects a color, font or radius in the CSS that is not in it.
- The site only presents: its text and screens follow the app, and requirements and guides stay in the README. The site test rejects a command or `.dmg` that differs from `README.md` and `README.pt-BR.md`. `site/index.html` is the template, with `{{area.key}}` in place of the text, and the build assembles one page per language, which also works without JavaScript. Page sentences live in `site/i18n/<language>.js`; the text of the pill and of the island comes straight from `linux/src/shared/i18n/` through `site/app-texts.js`, so a new site language has to exist in the extension first.
- Docs are in English in `<name>.md`, with Portuguese next to them in `<name>.pt-BR.md`: the three READMEs (root, `linux/` and `macos/`), `linux/CONTRIBUTING.md`, `GLOSSARY.md`, `DESIGN.md`, `PRODUCT.md` and the ADRs. Whoever changes one version changes the other in the same commit, and a link between docs leads to the version in the same language. `linux/tools/doc-pairs.test.js` (in `npm run check`) fails when a pair is missing or when its versions have a different number of headings, code blocks or images. The `DESIGN.md` tokens exist only in the English version. The `CLAUDE.md` files, `docs/agents/` and `shared/icons/README.md` are in English only; specs and plans, in Portuguese only.
- Changed visible behavior or structure: update the platform's `README.md`, `README.pt-BR.md` and `CLAUDE.md` (on Linux, structure and scripts are in `linux/CONTRIBUTING.md` and its pair), and the root ones when the change shows up here.

## Domain

- Names in code, tests, commits and issues use the vocabulary of [`GLOSSARY.md`](GLOSSARY.md). A new term or a new meaning goes into the glossary in the same commit; the end of it lists the ambiguities still open.
- Architecture decisions are in [`docs/adr/`](docs/adr/). Read the ADRs of an area before changing it; a new decision that is hard to reverse, surprises newcomers and came out of a real trade-off becomes a new ADR.

## TDD

Features and bug fixes follow red → green → refactor, one test at a time:

1. **Red:** a test on the module's public interface, seen failing for the right reason (for a bug: the reported symptom).
2. **Green:** the minimum code to pass.
3. **Refactor:** clean up with everything green, running the tests at each step.

Done means: each new test seen red and then green, and `npm run check` (Linux) or `swift test` (macOS) green.

A refactoring with no behavior change starts with characterization tests on the public interface, green against the current code. Prove that each one catches what it promises by breaking the code on purpose and seeing the test go red; only then change the inside.

A bug found in the middle of another change becomes a separate issue, with the red reproduction and the likely cause, outside the diff in progress.

## Architecture

Rules decided in the architecture review of December 2026; the platform guides say where each one lives.

- **Decision apart from the glue.** When and whether something happens (priority, deadline, cover, peek, hover) is a rule in a module testable without a shell and without a window (spied timer, manual clock); the UI code (St, SwiftUI, AppKit) only applies the result. UI without a unit test is thin glue, checked in the headless shell or with `--snapshot`.
- **A fact per type lives with its owner.** What varies by kind of activity goes in a table exhaustive by kind (a new kind without an entry does not compile); what varies by assistant goes in the data it delivers (`Meter` carries `level`). Consumers only read the finished fact.
- **A seam with two adapters.** A new port only when there is production and test (or two real implementations) behind it; a single adapter is just indirection.
- **One PR per module.** Refactoring goes in small PRs, one module at a time, each with the tests that cover it beforehand.

## Commits

Conventional Commits in English, lowercase (`fix: calendar goes back to the current month when the island closes`), checked by commitlint in husky's `commit-msg` hook. The hook is installed by `npm ci` in `linux/` and applies to the whole repository.

## Commands

Inside `linux/`: `npm ci`, `npm run check`, `npm test`, `npm run build`, `npm run smoke`, `npm run screenshots` (README images), `./install.sh` (details in `linux/CLAUDE.md`).

Inside `macos/`: `swift test`, `swift build`, `swift run Frodo --demo`, `sh scripts/bundle.sh` (details in `macos/CLAUDE.md`).

Inside `site/`: `npm test` and `npm run build` (assembles `site/dist/`, one page per language, with the icons from `shared/icons/`). To see the page, serve `site/dist/` over HTTP (`python3 -m http.server -d dist`); opened as a file, it does not load the modules.

At the root: `sh shared/hooks/claude-session.test.sh` tests the hook protocol.

Installation for Linux users: `curl -fsSL https://raw.githubusercontent.com/matheusjurkovich/frodo/master/linux/get.sh | sh` (test: `sh linux/tools/get.test.sh`).

## Agent skills

### Issue tracker

Issues are in GitHub Issues of `matheusjurkovich/frodo`, through `gh`. See `docs/agents/issue-tracker.md`.

### Triage labels

Five canonical labels with default names (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the root. See `docs/agents/domain.md`.
