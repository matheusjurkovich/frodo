# CLAUDE.md — frodo

Guide to this folder for Claude Code.

## Purpose

GNOME Shell 50 extension (Wayland) in TypeScript: a dynamic island at the top of the screen. Collapsed, it is the pill (time, battery,
RAM, media playing, Claude Code, Codex and Gemini CLI usage, and activities such as recording, meeting and music). Open, it is the island with the
General, Calendar, Workspaces, AI, Notifications, Performance, Mixer, GitHub and Spotify tabs (Workspaces, Mixer and Performance off by default; with up to 5 tabs all of them show the name in the header, with more only the selected one), plus settings and power menu. It runs inside `gnome-shell`, with no extra process (exception: Spotify Soloist, the optional player of the Spotify tab).
Product, tabs and pill priority: `README.md` (in this folder); scripts, images, how the hook works and data sources:
`CONTRIBUTING.md`. This directory is the Linux version of the monorepo; the general guide is in `../CLAUDE.md`.

## Layout

Code grouped by layer and domain. Imports only go down: `app → pill, tabs → features → settings → shared`.

| Path                     | Role                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/extension.ts`       | `enable`/`disable`: icons, `createServices`, top bar, islands and shortcuts (also runs in `unlock-dialog`: the services stay alive and the UI goes away)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `src/app/`               | The island: `services.ts` (`FrodoServices`, `createServices`), `island.ts` (composes `island-motion`, `island-pointer`, `island-placement`, `island-presence`, `island-surface`; the decision to show the peek at the time is in `peek-cycle.ts`, and the decisions to open and close (hover, top edge, closing on its own, open menu) are in `hover-intent.ts`, both tested without the shell; `island-pointer` only connects the St signals), `island-manager.ts`, language and time format (`localization.ts`: applies them before the services and rebuilds only the UI when they change), header, tab bar, power menu, top bar, monitors, GitHub notifier (`github-notifier.ts`, a source without a banner)                                                                                                                                                                                                                                                     |
| `src/pill/`              | Pill: idle view, activity view, feed, priority, policy of each kind of activity (`activity-kinds.const.ts`: how long it stays, whether it is an overlay, whether it breaks through the cover, whether it stays when the island opens), what makes two activities the same (`activity-subject.ts`: subject and details of each kind in a single `switch`; `sameSubject` swaps in place, `sameActivity` decides whether it is new), icon of each text item (`TEXT_ITEM_ICONS`), text and origin of the permission request and when the click lock renews (`shown-request.ts`: `requestText`, `requestOrigin` and `requestPlace`, read by the `AllowGuard` of `ActivityView`), rule of the Media playing item (`media-item.ts`), queue (`+N`), failures (`fault.ts`: `pickFault`) and effective background style (`surface-style.ts`: high contrast becomes Solid)                                                                                                      |
| `src/tabs/<tab>/`        | One flat folder per tab: `general`, `calendar`, `workspaces`, `claude` (AI tab), `notifications`, `performance`, `mixer`, `github`, `spotify`, `settings` (one `<section>-section.ts` per section)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `src/features/<domain>/` | Pure rule (`<subject>.ts`) and service (`<subject>-service.ts`, `claude-client.ts`) of each data source: `claude`, `codex`, `gemini`, `github` (`github-client.ts`: GraphQL through `Soup` and token through `libsecret`), `media`, `meetings` (includes `calendar-accounts`: GNOME Online Accounts that ask for attention), `notifications`, `spotify` (`spotify-client.ts`: Web API through `Soup`, PKCE sign-in with a `Soup.Server` only during the sign-in, refresh token through `libsecret`; `soloist-service.ts`: the Frodo player, the official Spotify Soloist, through `Gio.Subprocess`, with the controls over its local websocket when Frodo is the active device; `frodo-mpris-service.ts`: publishes the Frodo player as MPRIS while Soloist runs, for the media keys), `system` (includes `wifi-failure`: Wi-Fi failure through NetworkManager; `background-apps`: apps from the tray and from the background portal; `battery-alert`), `workspaces` |
| `src/settings/`          | Typed GSettings (`frodo-settings.ts`), schema values, Claude profiles, shortcut, tabs                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `src/shared/`            | UI texts (`i18n/`: one catalog per language, `t` and `setLanguage`), known GNOME phrases (`native-texts.ts`), `Emitter`, `Disposables`, `Timer`, formatting, geometry, spring curve (`spring.ts`), peek at the time (`peek.ts`), reordering (`reorder.ts`), `readTextFile`, `fileId`, `listDirectory` and `modifiedMs` (`files.ts`), `parseJson` and JSON guards (`json.ts`), `logUnlessCancelled` (`log.ts`), incremental file reading (`scan-files.ts`), poll/scan demand (`scan-gate.ts`), `Level`, `IslandHandle` (`island-handle.types.ts`), `shell-internals.ts` (includes `wirelessToggle()`), terminal launcher (`terminal.ts`), tab target (`tab-target.types.ts`), consumption (`consumption.ts`), quotas (`meter.ts`), AI providers (`ai-provider.const.ts`)                                                                                                                                                                                              |
| `src/shared/ui/`         | St components: buttons, cards, layout, ring, segment bar, segmented, switch, provider tile, line wrapping (`Wrap`), drag to reorder (`drag-reorder.ts`), icons, `ActorLoan`, motion (`motion.ts`), how long an animation lasts (`motion-scale.ts`: the only place that reads GNOME's "Reduced Motion", animations and slow-down), glass (`glass.ts`), sliding indicator (`sliding-indicator.ts`), island menu (`island-menu.ts`), loading on a button (`runBusy` in `buttons.ts`: spins the icon nonstop while the promise runs), loading skeleton (`skeleton.ts`), postponing a layout change to before the next frame (`next-frame.ts`), GNOME text in the Frodo language while the control is borrowed (`native-labels.ts`), theme color in Cairo (`cairo.ts`), failure banner of the tabs (`fault-banner.ts`), symbolic or colored icon (`symbolic-icon.ts`)                                                                                                     |
| `src/types/`             | Declarations missing from `@girs`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `tests/`                 | Jasmine runner (`entry.js` finds every `*.spec.ts`), polyfills and fixtures                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `tools/`                 | `headless.sh`: setup and run of the isolated headless shell, shared by the scripts; `smoke.sh`: isolated headless shell that enables, disables and re-enables; `devkit.sh`: nested live shell; `screenshots/`: doc images; `doc-pairs.test.js`: compares each doc with its Portuguese version                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `docs/`                  | README images (`*.png`, `demo.gif`) in English and, in `pt-BR/`, in Portuguese, generated by `npm run screenshots`; do not edit by hand                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `stylesheet.css`         | All the visuals (color exists only here)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `schemas/`               | GSettings schema                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `../shared/hooks/`       | `claude-session.sh`: hook of Claude Code, Codex and Gemini CLI (`codex` or `gemini` argument; without an argument, Claude) that writes the state of each session and, on `PermissionRequest`, waits for and returns the island's decision (shared with macOS; the build copies it to `dist/hooks/`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `../shared/icons/`       | Symbolic SVGs (`frodo-<name>-symbolic.svg`), shared with macOS                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `../docs/superpowers/`   | Specs and plans (redesign, architecture), in Portuguese                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

## Non-negotiable rules

| Rule                                                                                                                                                                                                                                                                                                                                      | Where it is checked                                                                                  |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Imports only go down: `app → pill, tabs → features → settings → shared`                                                                                                                                                                                                                                                                   | ESLint (`no-restricted-imports`)                                                                     |
| In `features/`, only `*-service.ts` and `*-client.ts` import `gi://` or `resource://` (type imports are allowed); the rest has tests                                                                                                                                                                                                      | ESLint (`no-restricted-imports`)                                                                     |
| A feature does not import another feature; a tab does not import another tab (what they share goes to `shared/`)                                                                                                                                                                                                                          | ESLint (`no-restricted-imports`)                                                                     |
| A tab talks to the island only through `IslandHandle` (`src/shared/island-handle.types.ts`)                                                                                                                                                                                                                                               | ESLint (a tab does not import `app/`)                                                                |
| A service does not know the UI; the UI subscribes to typed events (`Emitter`)                                                                                                                                                                                                                                                             | ESLint (layers and `shared/ui`)                                                                      |
| Every `connect`, timer and patch made in `enable()` is undone in `disable()` through `Disposables`                                                                                                                                                                                                                                        | `npm run smoke` (re-enables), review                                                                 |
| Private shell API only in `src/shared/shell-internals.ts`                                                                                                                                                                                                                                                                                 | review                                                                                               |
| A system control (Wi-Fi, Bluetooth, sliders, calendar) is the native one, borrowed (`ActorLoan`), never reimplemented; exception: the Mixer, which talks directly to `Gvc` because there is no native control per app                                                                                                                     | review                                                                                               |
| Color only in `stylesheet.css`; Cairo drawing reads from the theme (`get_theme_node()`); the highlight is `-st-accent-color`                                                                                                                                                                                                              | review                                                                                               |
| Color, font size (12, 14, 18, 24) and radius in `stylesheet.css` only with values from `../DESIGN.md`                                                                                                                                                                                                                                     | `tools/design-tokens.test.sh`                                                                        |
| An opaque background in `stylesheet.css` has a `.frodo-surface-glass` version (Frosted and Translucent)                                                                                                                                                                                                                                   | `tools/glass.test.js`                                                                                |
| A focus ring (`:focus` with an inner shadow) has a background to be painted on, in the selector itself or in its `:focus`                                                                                                                                                                                                                 | `tools/focus.test.js`                                                                                |
| Animation follows GNOME through `motion-scale.ts`: `springEase` already uses it, `ease` and `ease_property` receive `paced({…})`                                                                                                                                                                                                          | ESLint (`no-restricted-syntax`)                                                                      |
| A card that reads disk or D-Bus periodically runs only while visible (`whileMapped`)                                                                                                                                                                                                                                                      | review                                                                                               |
| No comments in code, tests, CSS, XML and shell scripts (only tool directives and the `unlock-dialog` one in `disable()`, required by extensions.gnome.org)                                                                                                                                                                                | ESLint (`.ts`), review (rest)                                                                        |
| UI text only in the catalogs (`src/shared/i18n/<language>.ts`), read through `t` when it is shown; never in a module constant, nor a sentence assembled from pieces                                                                                                                                                                       | ESLint (accented letter and `t` in `*.const.ts`), `catalogs.spec.ts` (forgotten translation), review |
| No npm dependency at runtime and no resident process; a short-lived process only from a user action (`git`, `gh`, `tar`) or from the hook. Exception: Spotify Soloist (the Frodo player), a child of the extension, starts only when the user plays something or pairs, and stops in `disable()`, on disconnect, on removal and when idle | review                                                                                               |
| Strict types, `import type` for types, no `console`, `===`                                                                                                                                                                                                                                                                                | `npm run typecheck`, `npm run lint`                                                                  |
| Module constant (`UPPER_CASE_NAME`) in `<module>.const.ts`; `interface`/`type` in `<module>.types.ts`, next to the module                                                                                                                                                                                                                 | ESLint (`no-restricted-syntax`)                                                                      |
| No `any`, neither explicit nor leaking from an untyped API                                                                                                                                                                                                                                                                                | ESLint (`strictTypeChecked`)                                                                         |
| File reading is asynchronous (`readTextFile`); `GLib.file_get_contents` only in tests (extensions.gnome.org flags the synchronous one)                                                                                                                                                                                                    | ESLint (`no-restricted-syntax`)                                                                      |
| Each paired doc (list in `../CLAUDE.md`) has an English and a Portuguese version, changed in the same commit                                                                                                                                                                                                                              | `tools/doc-pairs.test.js` (headings, code blocks and images), review (text)                          |

## Where it lives

Answer in order; the first "yes" decides.

1. Pure rule of a domain (parsing, calculation, priority)? → `src/features/<domain>/<subject>.ts` + `<subject>.spec.ts`.
2. Talks to GNOME, D-Bus, disk or network and reports through events? → `src/features/<domain>/<subject>-service.ts`.
3. GSettings key or a value stored in it? → `src/settings/`.
4. Used by only one tab? → `src/tabs/<tab>/`. Only by the pill? → `src/pill/`.
5. Shell of the island (header, tabs, power menu, position, monitors, composition)? → `src/app/`.
6. Generic, with no domain, used by two or more? → `src/shared/` (St component in `src/shared/ui/`).
7. Private shell API? → `src/shared/shell-internals.ts`, and only there.
8. A type missing from `@girs`? → `src/types/*.d.ts`.

The constants and types of module `x.ts` live next to it, in `x.const.ts` (only `const`) and `x.types.ts` (only `type`/`interface`). A module
that has only types or constants becomes just that file (`island-handle.types.ts`, `ai-provider.const.ts`). An object with behavior
(functions) is not a constant: its name is in camelCase and it stays in the module (`codexModels`).

New service: create it in `features/`, add the field to `FrodoServices` and the line to `createServices` (`src/app/services.ts`).
Whoever needs it receives it through the constructor.

## Texts

- A new text goes into the catalogs of all languages in the same commit; `tsc` reports what is missing, because the type comes from `en.ts`.
- A sentence with a number or a name is a whole function per language. A table per type uses the same keys as the type (`t.tabs[id]`).
- A service does not store a finished sentence: it stores a `Message` (`() => string`) or the reason, and the public getter returns the text. An object with a text getter cannot be copied with `...`, which freezes the language.
- Time, number, date and duration come from `shared/format.ts`, which follows the language and GNOME's 12- or 24-hour format.
- A new GNOME phrase in a borrowed control: add it to `native-texts.const.ts` (the shell's msgid) and to `t.native`. A label that holds an outside name (network, device, event) goes into `holdsOutsideName` (`shell-internals.ts`), which `relabel` consults.

## St pitfalls

- `min-height` in CSS **replaces** the computed minimum height, it is not a floor. Since the island's `St.Viewport` sizes the scrollable
  content by the minimum height, a box whose `min-height` is lower than its content gets squashed when the page scrolls. For a minimum row
  height, use a fixed child (`frodo-settings-strut`), never `min-height` on a box with variable content.
- `Clutter.BinLayout` respects a child's `x_align`/`y_align` only with `x_expand`/`y_expand`; without them, it centers. A page or
  content that has to stay at the top takes `y_align: START` and `y_expand: true`.
- A child's `y_expand` leaks to all its parents (`needs_expand`), and the layout slack ends up in them. A component that uses expand only
  to fill its own `BinLayout` (`SegmentBar`) stops the leak with an explicit `y_expand: false`; otherwise the height animated by
  `reveal`/`follow` shakes.
- A fractional height or width during an animation makes the parents round up and down at each frame, and the neighbor shakes by 1 px.
  `springEase` animates `width` and `height` in integers (`PIXEL_PROPERTIES`); do not animate size outside it.
- A fixed height (`height`) also becomes the minimum height, and St's `max-height` limits only the natural one. Animating the fixed height of
  the island scroll made the open island go past its ceiling while switching tabs; that is why `morphSize(…, within)` animates the natural
  height and limits the target to what fits in the parent (`fitInside`).
- Touching layout (position, size, `show`, moving a child to another parent) inside `notify::allocation`, `notify::width` or
  `notify::height` happens in the middle of the layout pass: the actor is only allocated in the next frame, Clutter warns "Can't
  update stage views … needs an allocation" and the frame comes out with the actor out of place. Postpone it with `beforeNextFrame`
  (`shared/ui/next-frame.ts`); `translation_*` and a mask can stay in the handler.
- On shutdown, the shell destroys `Main.layoutManager.uiGroup` without calling `disable()`, and the services keep emitting.
  `extension.ts` takes the UI down in the `destroy` of `uiGroup`, before the children die; a new component does not need to handle this.
- The shell's `ease()` finds only the transition of a property without `_` in its name: `rotationAngleZ` does not receive `repeatCount`. To
  spin nonstop, use `spin()` (`motion.ts`), which creates the `PropertyTransition` directly.
- `box-shadow: inset` is painted only on an actor with a border or with a background of alpha greater than zero. A focus ring on a
  transparent control needs a background in `:focus` (`overlay-hairline`).
- Inside a grab, St does not move the focus on its own: whoever holds the grab calls `global.focus_manager.navigate_from_event(event)` in
  `key-press-event` and registers the group with `add_group` (`island.ts`, like the shell's `modalDialog.js`).
- With layout pending, `actor.x` and `actor.y` return 0, and a new actor has a `NaN` transformed position. To measure, read
  `actor.allocation` or call `get_allocation_box()` first, which forces the layout (it is what the island does when scrolling to the focus).
- Taking an actor out of its parent drops the keyboard focus, and `Wrap` does that when it breaks the line. In the settings, a list that
  rebuilds itself uses a fixed `itemWrap` with `setItems` (recreating the `Wrap` shrinks the page and the scroll jumps) and `keepFocus`
  (`tabs/settings/keep-focus.ts`), which returns the focus to the button in the same place.
- The system's variable Ubuntu is thinner than the Google Fonts one the canvas uses: 400 and 500 in `../DESIGN.md` are 500 and 600 in
  `stylesheet.css`. Mono stays at 400.
- `St.PolicyType.EXTERNAL` hides the scrollbar and keeps the scrolling; `AUTOMATIC` makes the bar appear and disappear when the height
  changes (the blink when opening a submenu).
- A `row` with `y_align: START` measures its own height without a defined width, and text that wraps counts as a single line. That is why
  `panel-content.ts` sets `request_mode: Clutter.RequestMode.HEIGHT_FOR_WIDTH` on every page.
- A child hidden while it has a parent comes back visible when taken out and put back (`show_on_set_parent` stays `true`). Call `hide()`
  after `remove_child`, as `packGrid` does.

## Code patterns

- **Component:** a class with `readonly actor` and `destroy()` (`Component` in `src/shared/ui/lifecycle.types.ts`). The parent destroys its
  children in its own `destroy()`. Assemble it with the factories in `layout.ts`, `card.ts` and `buttons.ts` (`column`, `row`, `wrappedLabel`, `card`,
  `cardTitle`, `gate`, `contentButton`, `iconButton`, `textButton`, `chip`) and `island-menu.ts` (`islandMenu`, for the island's `PopupMenu`); use a loose `new St.*` only when no factory fits.
- **Service:** `extends Emitter<{changed: []}>`, state exposed through getters, a `destroy()` that stops timers, cancels I/O and calls
  `clearListeners()`. An async answer that arrives later is discarded through `#cancellable` (`Gio.Cancellable`, cancelled in
  `destroy()` and passed to every operation that accepts one) or through the counter that already separates requests (`#run`, `#session`),
  never through a `#destroyed` flag: the extensions.gnome.org guide advises against it. Emitting after `clearListeners()` does nothing, so
  `emit` needs no guard.
- **Error:** a `catch` without logging only when the returned value already tells the story (a file that may not exist, a process that is
  gone). Outside JSON goes through `parseJson` and files through `readTextFile`, with no `try` around them; a failure that
  should not happen goes to `logUnlessCancelled` (`shared/log.ts`).
- **Disposal:** `Disposables` for everything that has to be undone; a GObject signal with `disposables.signal(obj, obj.connect(…))`;
  an object with `destroy()` with `disposables.own(new X())`.
  Timers with `Timer` (`once`, `every`), never a loose `GLib.timeout_add`; a field timer is `disposables.own(new Timer())`, without a manual `stop()` in `destroy()`.
  Each AI provider exposes `meters(now)` (`MeterSource`, in `shared/meter.types.ts`); whoever needs the meters calls the service, with no `switch` per provider. Each `Meter` carries the `level` decided by the provider (Claude: `displayLevel`; Codex and Gemini: `meterLevel`); the UI and the quota notice (`quotaNotices`, through the `level` of `QuotaReading`) only read it, and the percentage shown is always `shownMeterPercent`. Whether the quota item of the pill appears (the Claude one always, the others only with the assistant on) is `quotaItemShown` (`pill/closed-items.ts`), used by the rotating mode, by the reading and by the segment.
- **Dependencies:** through the constructor, in a `<Name>Dependencies` interface. Actions go up through callbacks (`actions: {close,
openTab}`). Nothing global besides the shell's `Main` and `global`.
- **Native widget loan:** `ActorLoan` takes the actor from Quick Settings or from the calendar and returns it in its original order on
  close. A borrowed widget needs every visual property in Frodo's CSS (the user's theme restyles the native one).
- **Names:** files in kebab-case; CSS class `frodo-<component>[-<part>]`; time constant with its unit
  (`OPEN_DELAY_MS`, `MEMORY_SECONDS`).
- **Imports:** relative, ending in `.js` (`tsc` does not rewrite aliases and GJS loads the literal path).
- **Prettier:** 4 spaces, width 140, single quotes, no spaces inside braces, trailing comma.

## Tests

- Jasmine in `gjs`: `tests/entry.js` lists every `src/**/*.spec.ts`, esbuild bundles and `gjs` runs them. There is no list
  to maintain.
- A spec sits next to the file it tests, with the same base name (`claude-usage.ts` → `claude-usage.spec.ts`). A helper used by two
  specs goes to `tests/fixtures.ts` (`createSettings`, `Changes`, `waitFor`, `tmpDir`, `writeFile`, `fakeTimers`).
- `entry.js` replaces `resource:///org/gnome/shell/**/<name>.js` with `tests/shell/<name>.ts`, and `gi://Shell`, `Meta`, `Clutter`,
  `St`, `UPowerGlib` and `Gvc` with `tests/shell/<Namespace>.ts` (a missing stub breaks the build). The spec imports the same stub to
  configure and inspect it; a stub has only what some tested code touches. Schemas from outside Frodo are in
  `tests/shell/*.gschema.xml` (`shellSettings()`).
- A D-Bus service receives the connection through the constructor; the spec uses `PrivateBus` (`tests/fixtures.ts`), a `dbus-daemon` of its own,
  never the real bus. Long timer: spy on `Timer.prototype.every` and call the callback, without waiting.
- `tsconfig.json` is the development one (code + specs, Jasmine types); `tsconfig.build.json` compiles only the code.
- A pure rule is tested directly. A service is tested with fakes; `createSettings()` (`tests/fixtures.ts`) uses the schema compiled in
  `.build/` with an in-memory backend.
- New test names in English, describing the behavior; the old ones in pt-BR stay. `tests/setup.ts` sets the language to Portuguese, and `inLanguage('en', …)` (`tests/fixtures.ts`) tests another one.
- St UI has no unit tests: check it in the headless shell (below).
- TDD cycle and characterization: `../CLAUDE.md`, TDD section. Logic stuck in St code moves to a module testable without the shell before the test.

## Commands

All of them run inside `linux/`.

```shell
npm ci               # also installs the commit-msg hook (husky)
npm run check        # typecheck + lint + prettier + tests + tool tests (hook, get.sh, DESIGN.md tokens, glass, focus and doc pairs)
npm test             # only the tests (Jasmine in gjs)
npm run build        # tools/build.sh: src/ -> dist/ (formatted JS, without *.types.js) and logos in .build/logos/
npm run smoke        # build + isolated headless gnome-shell: enables, changes language with the island open and closed, disables and re-enables; fails if it does not end up ACTIVE
npm run format       # Prettier
./install.sh         # build and link of dist/ in ~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io
sh get.sh            # for users: downloads and installs the latest linux-v* release (curl … | sh); test: sh tools/get.test.sh
npm run pack -- 1.2.3  # build + frodo-linux-1.2.3.zip ready for extensions.gnome.org + frodo-logos.zip
npm run screenshots  # build + headless with sample data: rewrites docs/ (English) and docs/pt-BR/ (needs GStreamer and python3-pil); only one language: npm run screenshots -- pt
```

## Release

- The version comes from the commits: `release-please.yml` (root) keeps the `chore: release linux X.Y.Z` PR open with the version in
  `package.json` and the `CHANGELOG.md`. `fix:` bumps patch, `feat:` bumps minor, `!` or `BREAKING CHANGE` bumps major. Only commits
  that touch `linux/` count (release-please does not accept an extra path, so a change only in `shared/` does not produce a version).
- To release is to merge that PR: it creates the `linux-vX.Y.Z` tag and the release, and attaches the two zips from `tools/pack.sh`.
- The release PR does not run `ci-linux.yml` (a PR opened by `GITHUB_TOKEN` does not trigger workflows); the release job runs
  `npm run check` before packing and attaches nothing if it fails.
- Config in `release-please-config.json` and `.release-please-manifest.json` at the root. The first version is 1.0.0
  (`initial-version`), with the changelog counted from `bootstrap-sha`. That SHA exists in `master` only if the branch that
  brought release-please goes in with a merge commit or fast-forward, never squash or rebase; check the changelog of the first release
  PR before merging.
- `CHANGELOG.md` is generated by release-please and stays out of Prettier (`.prettierignore`).
- The repository needs Settings › Actions › General › "Allow GitHub Actions to create and approve pull requests" turned on.
- `frodo-linux-X.Y.Z.zip` is what goes to extensions.gnome.org. The Claude, Codex, Google and Spotify logos stay out of it
  (`../docs/adr/0010-logos-outside-the-package.md`): they go in `frodo-logos.zip`, which `get.sh` and `install.sh` put in
  `~/.local/share/frodo/icons/`. Without it, `GENERIC_ICONS` (`shared/ui/icons.const.ts`) picks the substitute. A new logo goes
  in both places and in the list of `tools/build.sh` and `tools/pack.sh`.
- Code from another extension requires a credit in `CREDITS.md`, which goes in the zip.

## Checking in the shell

**Smoke:** `npm run smoke` (`tools/smoke.sh`) at every change in composition, lifecycle or paths. The log is at the path
it prints.

**Headless by hand** (to look at the UI or debug):

```shell
npm run build
TMP=$(mktemp -d) && mkdir -p $TMP/data/gnome-shell/extensions $TMP/Desktop && ln -s "$PWD/dist" $TMP/data/gnome-shell/extensions/frodo@matheusjurkovich.github.io
env HOME=$TMP XDG_DATA_HOME=$TMP/data XDG_CONFIG_HOME=$TMP/config XDG_CACHE_HOME=$TMP/cache GSETTINGS_BACKEND=memory \
  dbus-run-session -- sh -c 'gnome-shell --headless --wayland --no-x11 --virtual-monitor 1440x900 --mode=ubuntu > "$HOME/shell.log" 2>&1 & until gdbus introspect --session --dest org.gnome.Shell --object-path /org/gnome/Shell > /dev/null 2>&1; do sleep 0.5; done; gnome-extensions enable frodo@matheusjurkovich.github.io; sleep 5; LC_ALL=C gnome-extensions info frodo@matheusjurkovich.github.io | grep State; kill $!'
grep -iE 'JS ERROR|CRITICAL' $TMP/shell.log | grep -i frodo
```

Expected: `State: ACTIVE` and no line in the final `grep`.

- The isolated env goes **before** `dbus-run-session`. Set inside it, the user's dconf gets overwritten (it has already wiped the list of
  enabled extensions). Compare `dconf dump /org/gnome/shell/` before and after.
- Use `--headless`, not `--devkit`: devkit freezes the frame clock with the window hidden (animation stopped, virtual click
  does not arrive).
- 1440x900 is the size of the design artboard.
- Virtual click: timestamp from `GLib.get_monotonic_time()`, press and release ~80 ms apart; alternative:
  `button.emit('clicked', 1)`.
- In headless, the power menu comes without items, and the Bluetooth and night light tiles may be missing (no gnome-session and gsd): it is
  the environment, not a bug.

**Live:** `npm run devkit` opens the shell nested in a window, isolated like the smoke test (including `FRODO_RUNTIME_DIR`, so as not to
overwrite the `alive` file of the real session and break approving from the island), and prints its D-Bus bus
(`env DBUS_SESSION_BUS_ADDRESS=<bus> notify-send …`). Keep the window visible, because hidden it freezes the
animations. It uses the real system D-Bus: clicking the Wi-Fi or Bluetooth tile turns the real one on or off.

**Doc images:** `npm run screenshots` (`tools/screenshots/run.sh`) after a visible change that appears in the README images.
Same isolation as the smoke test; the `tools/screenshots/probe/` extension turns on `unsafe_mode` (for `Eval`, `Screenshot` and
`Screencast`) and only moves the virtual pointer, never clicks: tabs and buttons go through `emit('clicked')`, found by the catalog text
(`probe.t`). Each language is a separate run, with the whole shell in it and the sample data from `tools/screenshots/samples/<language>.sh`. `Screencast` stops when the
process that called it exits, which is why the recording goes through `record.js`, which holds the connection. Check the images before the commit
(the Wi-Fi tile has the network name replaced with "Home" or "Casa"; other real data, such as sound devices and processes, shows up).

**Real session:** `./install.sh` and **log out right after**, without disabling or re-enabling the extension first. Wayland
keeps the old modules in memory; re-enabling with the new schema breaks the extension and can hide the top bar.

Shell code for reference: `gresource extract /usr/lib/gnome-shell/libshell-18.so /org/gnome/shell/<path>.js`. Theme:
`/usr/share/gnome-shell/theme/Yaru-dark/gnome-shell.css`.

## Commits and docs

- Conventional Commits in English, lowercase (`fix: calendar goes back to the current month when the island closes`), checked by
  commitlint (`@commitlint/config-conventional`) in husky's `commit-msg` hook. The subject does not start with an
  uppercase letter, nor with a proper noun (`fix: shortcut Super+Z …`, not `fix: Super+Z …`). A merge uses git's default message.
- A large change starts with a spec and a plan in `docs/superpowers/` at the root of the repository (`specs/` and `plans/`, date prefix).
- Changed visible behavior: update `README.md` and `README.pt-BR.md`. Changed structure, a script or a data source: update `CONTRIBUTING.md` and `CONTRIBUTING.pt-BR.md`. In
  both cases, update this file in the same commit, and both root READMEs when the change shows up there.
- The husky `commit-msg` hook applies to the whole repository and runs the commitlint installed in `linux/`: run `npm ci` here
  once, even if you are only going to change another folder.
