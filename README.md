# Frodo

[Português](README.pt-BR.md)

A dynamic island for your desktop. Approve what Claude Code asks for, keep an eye on your AI quotas and control the system without switching windows.

<p align="center"><img src="linux/docs/demo.gif" alt="Claude asks to run a command, the pill shows Deny and Allow once and confirms; then the island opens on the AI and GitHub tabs" width="800"></p>

Collapsed, it is a pill with the time, battery, memory and AI quotas. When something needs you, it changes and shows the button that solves it. Open, it becomes an island with tabs.

## Why use it

- **Light.** On Linux it runs inside GNOME Shell itself, with no Electron, no WebView and no extra process. The exception is the Spotify player, which is optional. On macOS it is a native app written in Swift.
- **Only what matters.** A permission request with Deny and Allow once, a meeting about to start, with a Join button, a failure with the button that fixes it, and a PR with a conflict or failing CI (off by default on macOS).
- **Everything on the island.** System controls, tabs and settings live in the same place, with no other window.

The GNOME extension speaks English, Portuguese, Spanish, Japanese, German, French and Korean. The macOS app is in Brazilian Portuguese only.

## Install

### Linux

You need GNOME Shell 50 on Wayland (`gnome-shell --version` shows yours).

```bash
curl -fsSL https://raw.githubusercontent.com/matheusjurkovich/frodo/master/linux/get.sh | sh
```

Log out and back in to load it. Running the command again updates it. Other ways to install are in the [Linux guide](linux/README.md#installation).

### macOS

You need macOS 14 or newer. Download [`Frodo-1.4.0.dmg`](https://github.com/matheusjurkovich/frodo/releases/download/macos-v1.4.0/Frodo-1.4.0.dmg) and drag it to Applications.

The app is not notarized yet, so macOS blocks the first launch. On macOS 14, right-click it and choose Open. From 15 on, try to open it and then allow it in System Settings › Privacy & Security.

### Connect the assistants

Sessions and permission requests arrive through a hook. Open Settings › AI and click **Install hook** on the assistant you use, then restart the assistant. On macOS, open Configurações › IA: **Instalar hook** (Install hook) covers Codex and Gemini CLI, and for Claude Code **Instalar hook e copiar bloco** (Install hook and copy block) copies a block that you paste into `~/.claude/settings.json`.

Step by step: [Linux](linux/README.md#claude-code-sessions) and [macOS](macos/README.md#ai-sessions).

## Take a look

<table>
  <tr>
    <td width="50%" valign="top"><img src="linux/docs/ai.png" alt="AI tab with the open sessions and the Claude, Codex and Gemini quotas"><br><b>AI</b><br>Claude Code, Codex and Gemini CLI sessions and quotas together.</td>
    <td width="50%" valign="top"><img src="linux/docs/github.png" alt="GitHub tab with the list of pull requests and what each one is missing"><br><b>GitHub</b> (Linux)<br>Your PRs with a conflict, requested changes or failing CI, with an alert on the pill.</td>
  </tr>
  <tr>
    <td valign="top"><img src="linux/docs/general.png" alt="General tab with system controls, sound, player and shortcuts"><br><b>General</b><br>System controls, sound, player and shortcuts.</td>
    <td valign="top"><img src="linux/docs/calendar.png" alt="Calendar tab with the month and the events of the day"><br><b>Calendar</b><br>The month and the events of the day. The pill tells you when a meeting is coming up.</td>
  </tr>
</table>

The images are from the Linux version, with sample data. The other tabs are in the [Linux guide](linux/README.md#tabs) and in the [macOS guide](macos/README.md#tabs).

## Linux and macOS

|               | Linux                                                                                     | macOS                                                                     |
| ------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Requirement   | GNOME Shell 50, Wayland                                                                   | macOS 14 or newer, Apple Silicon or Intel                                 |
| Built with    | TypeScript, inside GNOME Shell                                                            | Swift (SwiftUI + AppKit)                                                  |
| Language      | Seven, chosen in the settings                                                             | Brazilian Portuguese                                                      |
| Shared tabs   | General, Calendar, AI, Notifications, Performance and the mixer (Volume per app on Linux) | The same ones                                                             |
| Linux only    | GitHub, Spotify and Workspaces                                                            |                                                                           |
| Notifications | From every app                                                                            | Only those from Claude Code and Frodo's own notices                       |
| Mixer         | Volume per app                                                                            | Lists the apps, without volume per app                                    |
| Guide         | [`linux/README.md`](linux/README.md)                                                      | [`macos/README.md`](macos/README.md)                                      |
| Download      | [Releases](https://github.com/matheusjurkovich/frodo/releases) `linux-v*`                 | [Releases](https://github.com/matheusjurkovich/frodo/releases) `macos-v*` |

The other differences are in [What macOS does not allow](macos/README.md#what-macos-does-not-allow).

## Contributing

The contribution docs linked here are still in Portuguese.

- **Where things are:** `linux/` is the extension, `macos/` is the app, `site/` is the [Frodo page](https://matheusjurkovich.github.io/frodo/), `shared/` has the hook and the icons, and `docs/` keeps specs, plans and architecture decisions.
- **How to run it:** [`linux/CONTRIBUTING.md`](linux/CONTRIBUTING.md) and [Development on macOS](macos/README.md#development). Code rules are in [`linux/CLAUDE.md`](linux/CLAUDE.md) and [`macos/CLAUDE.md`](macos/CLAUDE.md).
- **Commits:** Conventional Commits in English, lowercase (`feat: ...`, `fix: ...`), checked by commitlint. Run `npm ci` in `linux/` once to install the git hook.
- **Large changes:** start with a spec and a plan in `docs/superpowers/`.
- **Releases:** each platform has its own version and tag. `linux-vX.Y.Z` produces `frodo-linux-X.Y.Z.zip` and `frodo-logos.zip`, and `macos-vX.Y.Z` produces `Frodo-X.Y.Z.dmg`.

## License and credits

[GPL-2.0-or-later](LICENSE): version 2 of the GPL or, at your option, any later version. The credits for the Claude tab logic and for the icons are in the [Linux guide](linux/README.md#license-and-credits).
