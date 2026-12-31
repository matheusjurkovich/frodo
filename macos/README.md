# Frodo for macOS

[Português](README.pt-BR.md)

macOS version of [Frodo](../README.md): the same floating island, at the top of the screen by default, written in Swift (SwiftUI + AppKit).

> **The interface is in Brazilian Portuguese only.** This guide quotes the labels as they appear on screen, with the English in parentheses: Configurações (Settings), Geral (General), Tela e posição (Screen and position), Pílula (Pill), Abas (Tabs), IA (AI) and Agenda (Calendar settings). To move the island to any corner or to the middle of an edge, open Configurações › Tela e posição.

## Pill

Collapsed, the island is the pill with the time (seconds are optional, in Configurações › Geral), date, notifications, battery, memory and the quotas of Claude Code, Codex (5 h and 7 days) and Gemini CLI (requests of the day). The Codex and Gemini items show a ring in the color of the assistant and disappear when it is turned off. The pill switches to whatever is going on: an AI session working; a permission request (from Claude Code and Codex, with the command in up to four lines, the tool and the repository, and Negar (Deny) and Permitir uma vez (Allow once) right there, which ignore clicks for the first 600 ms after the request appears, changes, moves or comes back into view; the one from Gemini CLI only tells you, and Abrir (Open) brings the terminal up); the confirmation of the decision ("Permitido uma vez" (Allowed once) or "Negado" (Denied), for 4 s, even in full screen); a failure (GitHub sign-in refused, Wi-Fi on with no network, Claude hook missing or calendar without access, for 5 s; clicking opens the tab that solves it); a GitHub alert (a PR of yours that got a conflict, requested changes or failing CI, and a review asked of you, with Ver (View), which opens the PR; turn it on in Configurações › Pílula, "Alertas do GitHub" (GitHub alerts); it uses the `gh` sign-in); a notification; music; volume; and a meeting. The border, the icon circle and the second line follow the state: red for a serious failure and for a PR with a conflict or failing CI, amber for a permission request, a session waiting on you, requested changes and a minor failure, blue for a meeting and a requested review; an allowed request has a green border. The order is the same as on Linux, except that AI working comes before music: notification, volume, recording, permission, waiting, decision, failure, meeting, GitHub, AI working and music.

On the left and right edges the pill stands upright. With a maximized window over it, it turns into a sliver (unless "Sempre à mostra" (Always shown) is on); in full screen it disappears and comes back only with the time, every now and then (Pílula, Tela cheia (Full screen)), except to approve a permission.

## Tabs

| Tab                              | What it shows                                                                                                                                         |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Geral (General)                  | Shortcuts to System Settings, quick actions (screenshot, terminal, files, lock, mute the microphone), sound (volume and microphone with the name of each device), player, battery and memory, open programs (collapsed, it shows up to 5 icons and the count) |
| Calendário (Calendar)            | Month and events of the day through EventKit, with the meeting link                                                                                   |
| IA (AI)                          | Selector with Todos (All), Claude, Codex and Gemini (only the assistants that are on). Todos has a summary of each one and the sessions; each assistant has limits, consumption and its own sessions |
| Notificações (Notifications)     | Those from Claude Code and Frodo's own notices                                                                                                        |
| Desempenho (Performance)         | CPU, memory and swap, GPU, disk with read and write, and the heaviest processes, with a button to end them (it asks for confirmation; system processes show a padlock) |
| Mixer de volume (Volume mixer)   | Output and microphone with device switching, volume and mute; the apps playing and those using the microphone (macOS 14.2+)                           |

The player shows title, artist, album and the progress bar (position and duration read through AppleScript while the card is in view and the track is playing); the cover comes only from Spotify. The power menu hides any action the system does not offer (no suspend when the Mac does not sleep, no log out, restart or shut down when the Mac is managed and its policy blocks them).

## Notices

With Frodo open, the Notificações tab and the pill get:

- **Pronto (Done):** when a Claude, Codex or Gemini session finishes answering (Configurações › IA, "Avisar quando terminar" (Tell me when it finishes)).
- **Cota (Quota):** when a quota goes up a level, at the same moment it changes color on the pill ("Cota em N%" (Quota at N%) with the usage at that time), and "Cota renovada" (Quota renewed) when it comes back (Configurações › IA, "Avisar cota alta" (Warn about a high quota)). Codex and Gemini go up at 80% and 95%; Claude follows its own rule, critical from 90% or earlier depending on the pace. The first reading when the app opens does not send a notice.
- **Memória alta (High memory use):** when the RAM in use goes over 90%; it only warns again after dropping below 80%.

## Settings

Six sections in Configurações: Geral, Tela e posição, Pílula, Abas, IA and Agenda.

- **Geral (General):** Abrir ao passar o mouse (Open on hover), Recolher sozinha após 5 s (Collapse on its own after 5 s), Mostrar segundos no relógio (Show seconds on the clock), Iniciar com o macOS (Start with macOS) and the two shortcuts. To change a shortcut, click Alterar (Change) and press the combination (with ⌘, ⌥ or ⌃; ⇧ only together with one of them); Esc or leaving the section cancels, and a shortcut already used by the other action warns you and is not saved.
- **Tela e posição (Screen and position):** position, Monitores (Monitors) and Fundo (Background): Sólido (Solid), Fosco (Frosted) or Translúcido (Translucent); the last two blur what is behind the island.
- **Pílula (Pill):** live preview, mode (Mínimo (Minimal), Compacto (Compact) or Rotativo (Rotating)), the items in the order you choose (drag them by the handle, use the arrows of the item or focus the handle and use ← →; remove and add), RAM em porcentagem (RAM as a percentage), Mostrar porcentagem da bateria (Show battery percentage), Atividade da IA (AI activity: Sempre (Always), Ao mudar (On change) or Nunca (Never)) and, under Tela cheia (Full screen), Mostrar a hora de tempos em tempos (Show the time every now and then).
- **Abas (Tabs):** hide tabs and change their order on the island, dragging by the handle, with the arrows of the row or with ↑ ↓ on the focused handle.
- **IA (AI):** Atualizar uso a cada N min (Refresh usage every N min), the notices, Mostrar uso restante em vez do usado (Show what is left instead of what was used), and one group per assistant: Acompanhar (Follow) turns it on or off, Perfis (Profiles) is for Claude Code, Limite diário de pedidos (Daily request limit) is for Gemini, plus the hooks.
- **Agenda (Calendar):** access to Calendar, Contas de Internet (Internet Accounts), for Google Calendar and others, and Avisar na pílula antes da reunião (Show on the pill before the meeting): Não avisar (Do not show), 5, 10 or 15 min.

The app is not a port of the Linux code: on GNOME, Frodo runs inside `gnome-shell`, and none of that exists on macOS. The design (tokens, sizes, spring animations) and the behavior come from the Linux version; see the map in [`docs/superpowers/specs/2026-10-28-frodo-macos-design.md`](../docs/superpowers/specs/2026-10-28-frodo-macos-design.md) (in Portuguese).

## Requirements

- macOS 14 (Sonoma) or newer, Apple Silicon or Intel
- To develop: Xcode 16 or newer (`swift test` needs it; the Command Line Tools alone have neither XCTest nor Swift Testing)

## Installation

Download `Frodo-<version>.dmg` from the [releases page](https://github.com/matheusjurkovich/frodo/releases) (`macos-v*` tags), open it and drag Frodo to Applications.

While the release is not notarized, macOS blocks the first launch. How to allow it depends on the version:

- **macOS 14:** right-click the app, choose Open and confirm.
- **macOS 15 and later:** try to open the app and close the warning. Then, in System Settings › Privacy & Security, under Security, click Open Anyway and confirm with your password. The button stays available for about an hour after the attempt.

## AI sessions

The IA (AI) tab and approving permissions from the pill depend on a hook in each assistant. On the first run the app copies the script to `~/Library/Application Support/Frodo/hooks/claude-session.sh` (the same one for all three).

**Claude Code:**

1. Open Configurações › IA and click **Instalar hook e copiar bloco** (Install hook and copy block).
2. Paste the `hooks` block into `~/.claude/settings.json`, along with whatever is already there (each profile, such as `~/.claude-work`, has its own `settings.json`).

**Codex and Gemini CLI:** in Configurações › IA, the **Instalar hook** (Install hook) button of each one writes the hook straight to `~/.codex/hooks.json` (or `$CODEX_HOME`) and to `~/.gemini/settings.json`, keeping what is already there and saving the previous version as `<file>.frodo.bak`. A file with invalid JSON is not touched: Frodo tells you and does not write. Restart Codex or Gemini CLI after installing. With Codex, you approve and deny from the island; Gemini CLI does not let hooks answer, so the island only shows the status and Abrir (Open) brings the terminal up.

The hook records the state of each session in `~/Library/Application Support/Frodo/run/` and, on `PermissionRequest`, waits for your decision on the island. The app writes its own pid to `run/alive`; with Frodo closed the hook does not wait. The `timeout` of `PermissionRequest` in the Claude Code `settings.json` has to be absent (default of 600 s) or 600.

The Codex quotas come from the rollouts in `~/.codex/sessions`; the Gemini CLI consumption comes from the chats in `~/.gemini/tmp` (Gemini CLI does not report its quota, so the island counts the requests of the day against the limit you chose).

The Claude Code credentials are in the Keychain (`Claude Code-credentials`, and `Claude Code-credentials-<hash>` for profiles with `CLAUDE_CONFIG_DIR`). Frodo reads them through `/usr/bin/security`, the same command Claude Code uses, and **does not renew the token**: when it expires (about 8 hours without using Claude Code), the IA tab keeps the last numbers with "Uso desatualizado" (Usage is out of date) until you open Claude Code again.

## What macOS does not allow

| Linux feature                                       | On macOS                                                               |
| --------------------------------------------------- | ---------------------------------------------------------------------- |
| Notifications from other apps                       | Only those from Claude Code and Frodo's own notices, up to the 100 newest. macOS does not expose the notifications of other apps |
| Workspaces                                          | No tab: there is no public API for Spaces                              |
| Wi-Fi, Bluetooth, airplane, power saver and Focus tiles | Shortcuts that open the right System Settings pane                 |
| Brightness                                          | No control: there is no public API for the built-in display            |
| Screen recording indicator                          | No indicator: another app's recording cannot be detected               |
| Hidden top bar                                      | Only the floating pill                                                 |
| Player (MPRIS)                                      | Music and Spotify, with progress; cover only on Spotify. Without the Automation permission, the card tells you |
| Mixer with volume per app                           | Only lists the apps playing and recording (macOS 14.2+): macOS does not let it change the volume of each app |
| Processes of every user in Performance              | Without root, processes of other users (and part of the system) do not show up |
| Open the exact terminal window of the session       | Abrir (Open) brings the terminal app to the front, not the window: picking the window would require Accessibility |

## Development

```shell
swift build                      # compiles
swift test                       # Core (395) and Platform tests, including the real hook
sh scripts/core-on-linux.sh      # only the Core, on Linux (Docker swift:6.1-jammy), without a Mac
swift run Frodo --demo           # sample data (Claude, Codex, Gemini, Mixer) and a script of activities
swift run Frodo --smoke          # starts, creates the islands and exits with 0
swift run Frodo --scan           # scans the real transcripts; shows time and peak memory
Frodo --calendar-check           # requests and checks access to Calendar (run it from the .app: open -W Frodo.app --args --calendar-check)
swift run Frodo --snapshot DIR   # renders each screen to PNG (tabs, AI tab per assistant, settings, pills)
sh scripts/bundle.sh             # dist/Frodo.app and dist/Frodo-<version>.dmg (universal)
```

`FRODO_VERSION`, `FRODO_SIGN_IDENTITY` (default `-`, ad-hoc) and `FRODO_OUT` adjust `bundle.sh`. Architecture and code rules: [`CLAUDE.md`](CLAUDE.md) (in Portuguese for now).

## License and credits

GPL-2.0-or-later. The logic of the Claude tab (credentials, usage windows, pace and projection, plan, profiles) comes from [Claude Code Usage Monitor](https://github.com/dvdstelt/ClaudeCodeUsage), by Dennis van der Stelt, also GPL-2.0-or-later, through the Linux version. Icons: [Phosphor Icons](https://phosphoricons.com) (MIT) and the Claude logo from [Simple Icons](https://simpleicons.org) (CC0), in `../shared/icons/README.md`.
