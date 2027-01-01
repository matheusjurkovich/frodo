# Contributing to Frodo for Linux

[Português](CONTRIBUTING.pt-BR.md)

How to build, test and find your way around the extension code. To install and use it, see the [`README.md`](README.md); code rules are in [`CLAUDE.md`](CLAUDE.md).

You need GNOME Shell 50 (Wayland), Node.js 20+, npm, `gjs` and `glib-compile-schemas`.

## From source

```bash
cd linux
npm install
./install.sh
```

`install.sh` builds into `dist/` and links `dist/` to `~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io`. On Wayland, log out and back in so that GNOME loads the new code, then:

```bash
gnome-extensions enable frodo@matheusjurkovich.github.io
```

## Scripts

| Command                 | What it does                                                                                                                              |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run build`         | `tools/build.sh`: compiles `src/` into `dist/`, formats the JS, copies the rest and sets the logos apart in `.build/logos/`               |
| `npm run typecheck`     | `tsc` in strict mode on the code and the tests                                                                                            |
| `npm run lint`          | ESLint (typescript-eslint strict + stylistic and the layer boundaries)                                                                    |
| `npm run format`        | Prettier                                                                                                                                  |
| `npm test`              | Jasmine running in `gjs`, with every `*.spec.ts` in `src/` and `tests/`                                                                   |
| `npm run check`         | Everything above, minus the build, plus the tool tests: hook, `get.sh`, design tokens, glass, focus and doc pairs                         |
| `npm run smoke`         | Build and isolated headless gnome-shell: enables, changes language with the island open and closed, disables and re-enables the extension |
| `npm run devkit`        | Build and gnome-shell nested in a window, to check things live                                                                            |
| `npm run screenshots`   | Build and headless gnome-shell with sample data; writes the images of `docs/` (English) and `docs/pt-BR/` (Portuguese)                    |
| `npm run pack -- X.Y.Z` | Build, `frodo-linux-X.Y.Z.zip` (release and extensions.gnome.org) and `frodo-logos.zip` (release only)                                    |

## Docs

Docs are in English, with a Portuguese version next to them in `<name>.pt-BR.md`: the three READMEs, this guide, `GLOSSARY.md`, `DESIGN.md`, `PRODUCT.md` and the ADRs in `docs/adr/`. Whoever changes one version changes the other in the same commit, and a link between docs leads to the version in the same language. `tools/doc-pairs.test.js`, in `npm run check`, fails when a pair is missing or when the two versions have a different number of headings, code blocks or images. The `CLAUDE.md` files, `docs/agents/` and `shared/icons/README.md` are in English only; specs and plans, in Portuguese only.

## Translations

The interface texts are in `src/shared/i18n/`, one file per language: `en.ts` is the reference, and the others have the same keys. To fix a translation, edit the file of that language and run `npm run check`. For a new language, copy `en.ts`, translate it and add the code to `language.const.ts`, `i18n.ts` and the `language` key of the schema. Why it is not gettext: [ADR-0011](../docs/adr/0011-own-translation-catalog.md).

Nobody fluent in Japanese, German, French or Korean has reviewed `ja.ts`, `de.ts`, `fr.ts` and `ko.ts`; corrections are welcome.

`catalogs.spec.ts` fails when a text is the same as the English one. If it really is the same (a proper name, for example), put its path in `SAME_TEXT`.

## Submitting to extensions.gnome.org

The `frodo-linux-X.Y.Z.zip` from `npm run pack` is what gets submitted at [extensions.gnome.org/upload](https://extensions.gnome.org/upload/). It carries only what runs, plus `LICENSE` and `CREDITS.md`. `tools/pack.sh` rejects what the [review](https://gjs.guide/extensions/review-guidelines/review-guidelines.html) would reject: a third-party logo, a compiled schema, a types-only module, a line with more than 200 characters, a missing license or credit, a `disable()` without the `unlock-dialog` comment and a description that does not declare the clipboard.

Before submitting, run [Shexli](https://pypi.org/project/shexli/), the analyzer the site recommends, on the zip:

```bash
python3 -m venv .build/shexli && .build/shexli/bin/pip install -U shexli && .build/shexli/bin/shexli frodo-linux-X.Y.Z.zip
```

One finding is expected: the clipboard (write only, on click, and declared in the description).

What to explain to the reviewer:

- **Shell hook** (`hooks/claude-session.sh`): it is run by Claude Code, Codex or Gemini CLI, at each session event, not by the extension. The user installs and removes it with a button.
- **User icon folder** (`~/.local/share/frodo/icons/`): any icon placed there replaces the one in the package. Brand logos do not go in the zip.
- **Spotify Soloist:** optional, and downloaded from the Spotify server only when the user clicks Install or Update.
- **Network:** quotas from `api.anthropic.com`, with the credential Claude Code stores on this computer (read only); GitHub, with the `gh` sign-in when there is one or with the token the user saves; Spotify, once connected; calendars of the GNOME accounts; and music covers. No telemetry.

## Images

The images in the READMEs here and at the root come from `npm run screenshots` (`tools/screenshots/run.sh`): in English in `docs/` and in Portuguese, with the same names, in `docs/pt-BR/`. To redo only one language, `npm run screenshots -- en` or `npm run screenshots -- pt`. Each language is a separate run, with the sample texts in `tools/screenshots/samples/<language>.sh`. The script starts an isolated headless gnome-shell in the language of the image, like the smoke test, with sample data: Claude Code sessions through the real hook, Codex quotas in a fake rollout, Gemini CLI requests in a fake chat, events in a local calendar, notifications through `notify-send`, an MPRIS player (`tools/screenshots/mpris.js`) and a local server that answers like GitHub and like the Claude quota API (`tools/screenshots/fake-api.py`, with fake tokens in the isolated environment). GitHub is pointed there by `FRODO_GITHUB_GRAPHQL_URL`; the Claude calls are redirected by the `probe`. A helper extension (`tools/screenshots/probe/`) unlocks the shell's `Eval`, redirects `api.anthropic.com` to the local server and `/proc/meminfo` to a sample file, and moves a virtual pointer only to hover the pill; tabs and buttons are found by the text in the Frodo catalog (`probe.t`) and triggered with `emit('clicked')`, without a real click, so as not to touch the real Wi-Fi or Bluetooth. The network name in the Wi-Fi tile becomes "Home" or "Casa".

The GIF is recorded with `org.gnome.Shell.Screencast`, converted to frames by GStreamer and assembled by `tools/screenshots/gif.py` (Pillow). It needs `gst-launch-1.0` with the MP4 decoder and `python3-pil`. `docs/social.png` (1280×640) is the sharing image of the repository, uploaded by hand in Settings › Social preview. Run it again when the UI changes and check the images before the commit. The General and Performance tabs show apps and processes from your machine: if something personal shows up, discard both with `git restore`.

## How the hook works

At each event, `hooks/claude-session.sh` writes the last event of the session to `$XDG_RUNTIME_DIR/frodo/sessions/<session_id>.json`, along with the Claude pid (`$CLAUDE_PID`). The extension watches that folder with `Gio.FileMonitor` and takes off the list any session that has ended (`SessionEnd`) or whose process has died. Codex and Gemini CLI use the same script, with `codex` or `gemini` as the argument.

On `PermissionRequest`, the hook creates `$XDG_RUNTIME_DIR/frodo/pending/<session_id>.<request>.json` and waits for the answer in `decisions/` with the same name. Clicking "Deny" or "Allow once" writes the decision, and the hook returns it to the assistant. When the request is answered in Claude Code's own dialog, the hook notices it from the next event of the session and exits.

The hook only waits if the extension is on with "Allow and deny from the pill" active: the extension writes the shell pid to `$XDG_RUNTIME_DIR/frodo/alive` and deletes the file when the option is turned off. The waiting time depends on `CLAUDE_CODE_ENTRYPOINT`: 590 s with `claude-desktop` and 15 s with any other value.

## Structure

Code grouped by layer and domain. Imports only go down: `app → pill, tabs → features → settings → shared`.

```
src/
  extension.ts            enable/disable: icons, createServices, top bar, islands and shortcuts
  app/                    the island: services.ts (creates the services), island.ts (one monitor), island-manager.ts
                          (one per monitor), panel-content.ts, header.ts, tab-bar.ts, power-menu.ts,
                          top-bar-visibility.ts, localization.ts (language and time format) and monitors.ts; island.ts is made of island-motion.ts (animation),
                          island-pointer.ts (hover and edge), island-placement.ts (position), island-presence.ts
                          (covered pill and peek) and island-surface.ts (glass)
  pill/                   pill: idle view, activity view, feed, priority, queue and failures
  tabs/<tab>/             one folder per tab: general, calendar, workspaces, claude (AI tab), notifications, performance, mixer,
                          github, spotify, settings
  features/<domain>/      pure rule and service of each data source: claude, codex, gemini, github, media, meetings,
                          notifications, spotify, system, workspaces
  settings/               typed GSettings, schema values, Claude profiles, shortcut and tabs
  shared/                 UI texts per language (i18n/), Emitter, Disposables, Timer, formatting, geometry, spring curve, file reading, level,
                          island contract for the tabs (island-handle.types.ts), terminal launcher and shell-internals.ts
    ui/                   St components: buttons, cards, layout, ring, segment bar, icons, actor loan,
                          motion (motion.ts and motion-scale.ts, which follows GNOME's Reduced Motion), failure banner of the tabs
  types/                  declarations missing from the @girs types
  **/<module>.const.ts    constants of the module (UPPER_CASE_NAME), next to it
  **/<module>.types.ts    types and interfaces of the module, next to it
tests/                    Jasmine runner (entry.js finds every *.spec.ts), polyfills and fixtures
tools/build.sh            build of dist/ and of the logos in .build/logos/
tools/pack.sh             extension zip and logo zip, with the extensions.gnome.org checks
tools/smoke.sh            isolated headless gnome-shell: enables, changes language with the island open and closed, disables and re-enables the extension
tools/devkit.sh           gnome-shell nested in a window, isolated, to check things live
tools/doc-pairs.test.js   compares each doc with its Portuguese version
tools/screenshots/        doc images: run.sh (headless with sample data), probe, fake server, MPRIS player and GIF
docs/                     images generated by npm run screenshots
../shared/hooks/          Claude Code hook that writes the state of each session (the build copies it to dist/hooks/)
../shared/icons/          symbolic SVG icons (credits in ../shared/icons/README.md)
```

Data sources in `src/features/`:

- Settings (`src/settings/frodo-settings.ts`): typed GSettings.
- RAM and battery (`system/system-state-service.ts`, `system/memory-service.ts`, `system/battery-service.ts`): reads `/proc/meminfo` and UPower. Memory is read every 30 s for the high RAM notice and every 5 s only while the pill shows RAM.
- Notifications (`notifications/notification-bridge-service.ts`): shell queue, count and notices for the pill. Opening a notification activates it and brings its app to the front, because apps that handle the click without an activation token (Electron, Chrome) do not get focus on their own on Wayland.
- Programs in the background (`system/background-apps-service.ts`): every app launched by GNOME runs in a systemd `app-*` scope; Frodo reads those scopes (only with the card visible, every 5 s) and counts the app when some process in the scope is its executable (real path, name or the same folder as the launcher) or has its name, and only if the app appears in the application menu (a scope with a hidden `.desktop`, such as `com.google.Chrome`, falls back to the visible twin with the same executable). Leftovers of the app in the scope (an `ssh-agent`, for example) do not count. Tray icons (`org.kde.StatusNotifierWatcher`, for an app opened outside a scope) and the `org.freedesktop.background.Monitor` portal (Flatpak) also count. Closing asks the app to `quit` and, if it has no such action, sends SIGTERM to its processes (Flatpak with no process found: `flatpak kill`).
- Battery notices (`system/battery-alert-service.ts`, rule in `system/battery.ts`).
- Claude (`claude/claude-service.ts`, `claude/claude-client.ts`, `claude/claude-profiles-service.ts`): usage and limits per profile. It only reads the token from `.credentials.json`; Claude Code itself renews it. With an expired token, the last numbers stay on screen with "Usage is out of date. Open Claude Code to update it." until Claude Code is used again.
- Claude transcripts (`claude/claude-transcripts-service.ts`): persistent index in `$XDG_CACHE_HOME/frodo/claude-index.json`, read in chunks and only for the new bytes.
- AI sessions (`claude/claude-sessions-service.ts`): state coming from the hook (Claude Code, Codex and Gemini CLI, each with its own `provider`), watched with `Gio.FileMonitor`; it also installs the Codex and Gemini hooks.
- Codex (`codex/codex-service.ts`): quotas from the tail of the newest rollout and consumption of the last 30 days.
- Gemini CLI (`gemini/gemini-service.ts`): requests of the day (estimated quota) and consumption of the last 30 days.
- Media (`media/media-service.ts`): MPRIS with its own proxies.
- Workspaces (`workspaces/workspaces-service.ts`), screen recording (`system/recording-service.ts`), volume (`system/volume-service.ts`) and meetings (`meetings/meetings-service.ts`, with the Meet link through `meetings/meet-link-client.ts`).
- Mixer (`system/mixer-service.ts`): streams of each app, output, microphone and recording apps through the shell's `Gvc.MixerControl`, with signals only.
- Spotify (`spotify/spotify-service.ts`, `spotify/spotify-client.ts`): Web API through `Soup`, PKCE sign-in with a `Soup.Server` only during the sign-in, and refresh token in `libsecret`. Frodo player (`spotify/soloist-service.ts`, `spotify/soloist-client.ts`): installs, starts and stops Spotify Soloist through `Gio.Subprocess` and reads its log for pairing and idleness. With Frodo playing, pause, resume, skip, volume, shuffle and repeat go through Soloist's local websocket (`--ws 127.0.0.1:0`), without passing through the Spotify server.
- Performance (`system/performance-service.ts`): CPU, memory, disk and processes from `/proc`, GPU from the DRM `fdinfo` (Intel and AMD; proprietary NVIDIA does not expose it), every 2 s and only with the tab open.

Architecture rules:

- Imports only go down: `app → pill, tabs → features → settings → shared` (ESLint).
- In `features/`, only `*-service.ts` and `*-client.ts` talk to GNOME; the rest is pure rule, covered by tests (ESLint).
- A feature does not import a feature; a tab does not import a tab (ESLint). Tabs talk to the island through `IslandHandle`.
- Specs sit next to the file they test (`<name>.spec.ts`), found on their own by `npm test`.
- A service does not know the UI; the UI subscribes to typed events (`Emitter`).
- Every `connect`, timer and patch made in `enable()` is undone in `disable()` through `Disposables` (`npm run smoke` re-enables the extension).
- Access to private shell internals stays isolated in `src/shared/shell-internals.ts`.
- System controls reuse GNOME's native Quick Settings (borrowed while the island is open) instead of reimplementing them.
- Color exists only in `stylesheet.css`. The TypeScript code holds no color; Cairo drawing reads the color from the theme (`get_theme_node()`).
- The highlight (tile on, selected day, primary button, window count of an app, ring of the active workspace) comes from the system accent (`-st-accent-color`), so changing the GNOME accent changes the island right away. Only the brand and state colors (Claude, models, ok, warning and danger) are fixed.
- A card or page that reads disk or D-Bus periodically runs only while it is visible (`whileMapped`).
