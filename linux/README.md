# Frodo for Linux

[Português](README.pt-BR.md)

GNOME Shell version of [Frodo](../README.md). A lightweight dynamic island for GNOME Shell 50. The pill shows the time, battery, RAM and the Claude Code, Codex and Gemini CLI usage, and changes with what is happening on the system; open, it becomes an island with nine tabs, one of them with the GitHub pull requests that need you and another with Spotify.

It runs inside gnome-shell itself, with no extra process. The exception is the optional player of the [Spotify](#spotify) tab.

<p align="center"><img src="docs/demo.gif" alt="Claude asks to run a command, the pill shows Deny and Allow once and confirms; then the island opens on the AI and GitHub tabs" width="720"></p>

- [Requirements](#requirements) and [Installation](#installation)
- [Claude Code sessions](#claude-code-sessions), [Codex and Gemini CLI](#codex-and-gemini-cli)
- [Tabs](#tabs), [GitHub](#github) and [Spotify](#spotify)
- [Pill states](#pill-states), [Shortcuts](#shortcuts-for-the-permission-request) and [Keyboard](#keyboard)
- [Position](#position), [Background](#background) and [Animations](#animations)

To build, test or change the code, see [`CONTRIBUTING.md`](CONTRIBUTING.md) (in Portuguese for now).

## Requirements

- GNOME Shell 50 (Wayland)
- `glib-compile-schemas`, used by `get.sh`

## Installation

### With one command

```bash
curl -fsSL https://raw.githubusercontent.com/matheusjurkovich/frodo/master/linux/get.sh | sh
```

`get.sh` downloads the zip of the newest `linux-v*` release, installs it with `gnome-extensions`, compiles the schema, puts the [logos](#logos) in the user folder and turns the extension on; you need neither a clone of the repository nor Node. Running it again updates. On Wayland, log out and back in to load it. If the extension was installed by `install.sh` (a link to `dist/`), it stops without touching anything.

### From the release

Download `frodo-linux-<version>.zip` from the [releases page](https://github.com/matheusjurkovich/frodo/releases) (`linux-v*` tags) and install it:

```bash
gnome-extensions install --force frodo-linux-<version>.zip
```

Log out and back in, then turn it on with `gnome-extensions enable frodo@matheusjurkovich.github.io`.

### Logos

The extension package uses generic icons in place of the Claude, Codex, Google and Spotify logos. To see the logos, download `frodo-logos.zip` from the same release and extract it into the user icon folder (`get.sh` already does this):

```bash
unzip -o frodo-logos.zip -d ~/.local/share/frodo/icons
```

Any `frodo-<name>-symbolic.svg` in that folder replaces the icon of the same name in the package. To go back to the generic ones, delete the folder and log in again.

### Uninstall

Before uninstalling, click **Remove hook** in Settings › AI on the assistants where you installed the hook. Otherwise they keep calling a script that no longer exists.

## Claude Code sessions

The AI tab shows the Claude Code sessions, and the pill shows the permission requests, both through a hook. To install it, open Settings › AI › Claude Code and click **Install hook** (the notice on the AI tab has the same button). Frodo adds the hook to `~/.claude/settings.json` without touching the ones already there, and the previous file is kept as `settings.json.frodo.bak`. Restart Claude Code afterwards. With the hook installed, the same button becomes **Remove hook** and takes out only what belongs to Frodo.

Each Claude Code profile (`CLAUDE_CONFIG_DIR`, such as `~/.claude-work`) has its own `settings.json`, and the button only writes to `~/.claude`. On the other profiles, install it by hand; without the hook, the sessions of that profile do not show up.

<details>
<summary>Install by hand: <code>hooks</code> block for <code>settings.json</code></summary>

Add the block to the `settings.json` of the profile, along with whatever is already in `hooks`. It is the same command for every event.

```json
{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io/hooks/claude-session.sh"
          }
        ]
      }
    ],
    "UserPromptSubmit": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io/hooks/claude-session.sh"
          }
        ]
      }
    ],
    "PreToolUse": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io/hooks/claude-session.sh"
          }
        ]
      }
    ],
    "PostToolUse": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io/hooks/claude-session.sh"
          }
        ]
      }
    ],
    "PostToolUseFailure": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io/hooks/claude-session.sh"
          }
        ]
      }
    ],
    "PermissionRequest": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io/hooks/claude-session.sh"
          }
        ]
      }
    ],
    "Notification": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io/hooks/claude-session.sh"
          }
        ]
      }
    ],
    "PreCompact": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io/hooks/claude-session.sh"
          }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io/hooks/claude-session.sh"
          }
        ]
      }
    ],
    "SessionEnd": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io/hooks/claude-session.sh"
          }
        ]
      }
    ]
  }
}
```

</details>

The expanded row of a session has Open in terminal, which is dimmed with "Window not found" when no window shows up in the process chain of the session (inside tmux, for example), and, on idle ones, Remove from list, which does not close the island. With no sessions, the tab says whether the hook of the selected assistant is missing or whether you only need to open it in the terminal.

### Allow from the island

The pill and the session row on the AI tab (in an amber box with the whole command, with no need to expand; an MCP tool appears as `action (server)`) show Deny and Allow once while the request is open. Deny sends "Denied from the Frodo island." and Claude keeps working. Codex works the same way, and you can still answer in Claude Code's own dialog.

The island waits for your answer for up to 590 s in Claude desktop sessions and 15 s in the others. After that, or on Gemini CLI, which does not send the request to the island, the session row shows "Answer in the terminal" with the step. With "Allow and deny from the pill" off, the request goes only to the dialog, with no delay.

The `timeout` of `PermissionRequest` in `settings.json` has to be absent (default of 600 s) or 600; with a lower value, Claude Code kills the wait before the click.

### Codex and Gemini CLI

In Settings › AI, each one has its own **Install hook**, which writes to `~/.codex/hooks.json` (or `$CODEX_HOME`) and to `~/.gemini/settings.json`, without touching the hooks already there (the previous file is kept as `<file>.frodo.bak`). Restart the CLI afterwards; Codex asks you to trust the new hook.

- **Codex:** sessions with status, and permission requests allowed or denied from the island, as in Claude Code. Quotas (5 h window and week) and consumption come from `~/.codex/sessions/**/rollout-*.jsonl`.
- **Gemini CLI:** status only. Gemini does not let hooks answer requests (`BeforeTool` with `allow` does not skip the confirmation, and `Notification` is only a notice), so the pill tells you and offers Open. Consumption comes from `~/.gemini/tmp/*/chats/`; the quota is estimated by counting the requests since midnight Pacific time against the limit you chose (1,000, 1,500 or 2,000).

## Tabs

| Tab            | What it shows                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| General        | Controls from the native Quick Settings (borrowed while the tab is open): Wi-Fi, Bluetooth, power mode and do not disturb, with airplane mode, night light and dark style folded into More settings, next to sound, microphone and brightness with the device of each one; below, the player on one line (cover, track, progress and controls, only when something is playing), shortcuts and open programs (those with a window and, under "In the background", those from the tray and the portal; the x in the corner closes them) |
| Calendar       | Month grid and event list from the native calendar                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Workspaces     | One thumbnail per workspace, with its open windows; clicking switches to it, and there is a New workspace card                                                                                                                                                                                                                                                                                                                                                                                                                        |
| AI             | Claude Code, Codex and Gemini CLI. Under All, a single list of sessions and, below it, a strip with the two quotas of each assistant, which opens its details; under each one, limits, token consumption and its own sessions. The Gemini quota is estimated from the requests of the day, because the CLI does not report it. The amber counter in the header says how many sessions are waiting on you                                                                                                                              |
| Notifications  | List of notifications (clicking opens the app), do not disturb and clear all                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Performance    | CPU, memory, GPU and disk, with 60 s of history (with no GPU reading, as on proprietary NVIDIA, its card disappears); the 5 heaviest processes, sortable by CPU, RAM or GPU (by GPU, only those using it), with a button to end them (it asks for confirmation; processes of another user or essential to the session have a padlock). It only reads `/proc` while the tab is open                                                                                                                                                    |
| Volume per app | Volume and mute for each app with sound open (plus System sounds), the output and the microphone with device switching, and the apps using the microphone, each with Mute/Unmute                                                                                                                                                                                                                                                                                                                                                      |
| GitHub         | Your open pull requests that need something (conflict, requested changes, failing CI, ready to merge) and the reviews asked of you, in a single column, with filters, details for each PR, checks, the account in the footer and the alert counter in the header. See [GitHub](#github)                                                                                                                                                                                                                                               |
| Spotify        | Search for songs, artists, albums and playlists, Your playlists and Liked songs, Playing now with controls and volume, Playing on to change the device, and the account in the footer. It plays on this computer through Spotify Soloist. See [Spotify](#spotify)                                                                                                                                                                                                                                                                     |

The default order is General, Spotify, AI, GitHub, Notifications and Calendar; Workspaces, Volume per app ("Volume" in the header) and Performance start hidden, because GNOME already covers the basics of them, and are turned on in Settings › Tabs. With up to 5 visible tabs, all of them show their name in the header; with more, only the selected one does, and the others show just the icon (and the counter, when there is one).

<table>
  <tr>
    <td width="50%"><img src="docs/general.png" alt="General tab: Wi-Fi, power mode, do not disturb, More settings, volume, microphone, the player playing and shortcuts"><br><sub>General</sub></td>
    <td width="50%"><img src="docs/calendar.png" alt="Calendar tab: month grid and today's events"><br><sub>Calendar</sub></td>
  </tr>
  <tr>
    <td><img src="docs/ai.png" alt="AI tab: Claude, Codex and Gemini cards and the session list"><br><sub>AI</sub></td>
    <td><img src="docs/notifications.png" alt="Notifications tab with a GitHub alert and an email"><br><sub>Notifications</sub></td>
  </tr>
  <tr>
    <td><img src="docs/performance.png" alt="Performance tab: CPU, memory, GPU, disk and processes"><br><sub>Performance</sub></td>
    <td><img src="docs/workspaces.png" alt="Workspaces tab with two workspaces and the New workspace card"><br><sub>Workspaces</sub></td>
  </tr>
  <tr>
    <td><img src="docs/github.png" alt="GitHub tab: filters, PRs with a conflict, requested changes, failing CI, reviews and ready to merge"><br><sub>GitHub</sub></td>
    <td><img src="docs/github-conflict.png" alt="GitHub tab with a conflicting PR open: rebase command, checks and buttons"><br><sub>GitHub · PR with a conflict</sub></td>
  </tr>
</table>

The gear in the header opens the settings, all of them inside the island, in a sidebar with eight sections: General (language, behavior and shortcuts), Screen and position (3×3 grid, monitors, background and top bar), Pill, Tabs, AI (refresh interval, whether usage shows what is left or what was used, notices, permissions and one group per assistant with the Follow switch, Claude profiles, hooks and Gemini daily limit), GitHub (account, repositories and how often to check, alerts and where to alert), Spotify (account, Spotify app and playing on this computer; once connected, the Spotify app moves to the end) and Calendar (Google Calendar and the notice before a meeting); there is no separate preferences window. The button next to it opens the power menu (suspend, log out, restart and power off). During a screen recording, the header shows Stop recording. In Settings › Tabs you can hide each tab and change their order by dragging the handle (or with ↑ ↓ on the focused handle); the island opens on the first visible tab. If all of them are hidden, the first one stays visible.

<p align="center"><img src="docs/settings.png" alt="Settings inside the island: sidebar with sections and the General section open" width="640"></p>

### Language and time

Frodo speaks English, Portuguese, Spanish, Japanese, German, French and Korean. On Automatic (the default), it uses the language of the computer, or English when it does not speak it. To change it, open Settings › General › Language; it takes effect right away, without logging out. Wi-Fi, Bluetooth, sound and calendar are GNOME controls: inside the island they follow Frodo's language, and outside it they stay in the computer's. Windows that GNOME itself opens, such as the one asking for the Wi-Fi password, do not change.

Nobody fluent in Japanese, German, French or Korean has reviewed those four translations. If something sounds wrong, the text is in `src/shared/i18n/` (`ja.ts`, `de.ts`, `fr.ts` and `ko.ts`), and the [development guide](CONTRIBUTING.md#traduções) (in Portuguese for now) shows how to fix it.

The time follows the 12 or 24-hour format chosen in Date & Time, in the GNOME Settings, in any language.

## GitHub

The GitHub tab reads your open pull requests and the reviews asked directly of you through the GitHub GraphQL API, with the token the GitHub CLI already keeps in the GNOME keyring (`gh auth login`); with no keyring, it reads `~/.config/gh/hosts.yml`. When you are not signed in, the tab offers Sign in from the terminal, which opens `gh auth login --web`, and checks the sign-in again each time you open it. In Settings › GitHub you can switch to a personal token (read-only access to PRs and checks), kept in the keyring and never in GSettings. The search runs every 2, 5, 10 or 15 min (default 5), 20 PRs at a time, without starting a process; "All mine" searches any repository and "Only these" limits it to a list of `owner/repository`.

Each PR gets one kind, listed in this order (a PR waiting for your review always counts as Your review requested, even with a conflict): Conflict (it cannot merge on its own; it shows how many commits the base got and the rebase command to copy), Changes requested (with the text of the review), CI failed (with the checks), Your review requested and Ready to merge. A PR of yours that is only waiting for a review or for checks to finish is left out. The main button opens the PR in the browser (for CI, the checks tab; for a review, the files). A review asked only of your team does not show up.

An alert goes out when a PR enters a kind turned on under "Alert when" (conflict, requested changes, CI and review): on the pill, for 5 seconds, with the View button, which opens the tab on the PR; on the Notifications tab, with no banner, until you open or dismiss it; and on the red counter in the header. Each of the three has its own switch under "Where to alert". The first cycle after logging in, changing the account or changing the repositories only records what is already there, without alerting. You can mute a PR from its details.

<p align="center"><img src="docs/settings-github.png" alt="Settings › GitHub: account, how it connects, repositories, alerts and where to alert" width="640"></p>

## Spotify

The Spotify tab talks to the Spotify Web API through your own account and requires Spotify Premium (Spotify only lets you control the player with Premium). It searches songs, artists, albums and playlists (10 at a time, with "More results"), lists Your playlists and your Liked songs, plays any result and shows Playing now (cover, progress, shuffle, repeat and volume) and Playing on, to move the music to another device. Spotify only hands over the track list of your own playlists and of collaborative ones; other people's play in full. The list of each playlist shows the first 50 tracks (when played, it goes through to the end), and Liked songs plays the latest 50. While the Frodo player is on, it shows up on the system as an MPRIS player ("frodo (Spotify)"): the media keys on the keyboard and the GNOME media control play, pause and skip.

To connect, Spotify asks for an app of your own in the [developer dashboard](https://developer.spotify.com/dashboard), in development mode (up to 5 users, all of them with Premium):

1. Create an app and check Web API.
2. Under Redirect URIs, add `http://127.0.0.1:43117/callback`.
3. Copy the Client ID, paste it in Settings › Spotify › Spotify app and click Save. Then, Account › Connect.

The sign-in uses OAuth with PKCE: Frodo opens the browser and listens only on `127.0.0.1:43117` while the sign-in is open (up to 5 min). The refresh token is kept in the GNOME keyring (never in GSettings or in a Frodo file) and is deleted when you Disconnect or change the Client ID. With the island closed, the API is only called while the Frodo player is on; then, or with the tab in view, the player is read every 5 s.

To play on this computer, Frodo uses [Spotify Soloist](https://developer.spotify.com/documentation/soloist), the official Spotify client without a window (about 30 MB idle and 50 MB playing). Unofficial clients such as librespot, go-librespot and spotifyd do not work: Spotify refuses their audio key on new accounts. In Settings › Spotify › Play on this computer:

1. **Install** downloads Soloist from the Spotify server (`soloist-builds.spotifycdn.com`) to `~/.local/share/frodo/bin/` (with `soloist` on the `PATH`, it uses that one). The binary never ships in the extension package.
2. **Soloist key:** create it at [developer.spotify.com/dashboard/soloist](https://developer.spotify.com/dashboard/soloist) with the Premium account, paste it and save. Frodo stores it with `soloist setup-api-key` through standard input, in `~/.local/share/frodo/soloist/`.
3. **Pair**, once: Frodo starts Soloist and you choose "frodo" among the devices in the Spotify app (phone or computer, on the same network). After that the sign-in is saved.

Soloist starts when you press play with nothing playing or choose "This computer (frodo)" under Playing on, and stops on Remove, when you disconnect, when the extension is turned off and after 5, 15, 30 or 60 min idle. Each version of it expires in 90 days; after that the player does not start until you click **Update**, in the same place as Install. Frodo never downloads Soloist without that click. Two crashes within a minute become an error, with no restart loop. With Frodo playing, the controls go straight to Soloist on this machine (the sound changes in less than 0.3 s); on other devices, through the Web API.

## Pill states

<p align="center"><img src="docs/pill-idle.png" alt="Idle pill with time, date, notifications, network and battery"></p>

Collapsed, the pill shows the time, date, notifications, network and battery. In Settings › Pill you can choose the mode (Minimal, only the clock; Compact, everything together; Rotating, with battery, RAM and the AI quotas taking turns in one spot every few seconds), the order of the items (dragging the chip by the handle, or with ← → on the focused handle) and which ones are in, with a preview of the real pill at the top. The system icons can be added separately (Bluetooth, Sound, Microphone, Do not disturb and Battery, the same ones as in the top bar, which only appear when GNOME shows them; "Show battery percentage" in Settings › Pill turns on GNOME's native percentage; the RAM item shows the memory icon with the value, and "RAM as a percentage", which only appears with the RAM item on the pill, changes `9.8 GB` to `61%`), and the rest stays under "Other system icons", without repeating network and battery. Codex · 5 h, Codex · week and Gemini · today come with a ring in the color of the assistant, and a high or critical quota changes the color of the ring and of the number; items of an assistant turned off in Settings › AI disappear. The GitHub item shows the PR icon with the number of alerts (it disappears when there are none). The Media playing item shows the cover of what is playing on Spotify, YouTube Music or another MPRIS player, or on the Frodo player of the Spotify tab (read from the Web API every 5 s while it is on), with rounded corners, and disappears when nothing is playing; "Media playing", in Settings › Pill (it only appears with that item on the pill), chooses Cover, Cover and song (default) or Cover and album. There is also "Extension icons": the indicators other extensions put in the top bar (AppIndicator, resource monitors and the like) appear on the pill, only to look at; clicking still opens the island. When something happens, the pill switches to an activity for at most 5 seconds and goes back to idle; the same activity only reappears when it changes (a new recording, another track, music resumed). The AI working (Claude Code, Codex and Gemini CLI, with the repo and the file or command of the step) follows "AI activity" in Settings › Pill: On change (default) shows each new step for 3 seconds and ignores the changes of the same session for the next 10 seconds, so it does not flicker; Always keeps the session with the latest event on the pill while it works; Never does not show it. A permission request and a waiting session appear in any mode. Compact mode starts with the Claude session ring (percentage of the 5 h quota, or of the week or today, depending on the item, always with the period in the text), before time, date, notifications, network and battery; if you already changed the list, yours is kept. Opening the island marks the ongoing activities as seen. With more than one at the same time, this order of priority applies, and the one that was interrupted comes back later with its full time (5 seconds; 3 for the AI working). When there are other states in line, the one showing gets a `+N` chip with how many are left:

1. Notification received (any that is not critical), for 5 seconds each. It becomes a card with the rounded avatar, the app, the title, the body and an X in the corner, which takes the notification off the pill and moves to the next in line (it stays on the Notifications tab). Notifications that arrive while the screen is locked appear on the pill when you unlock it. When RAM goes over 90% in use, Frodo sends the notification "High memory use" (again only after dropping below 80%). The battery sends "Low battery" at 20%, "Critical battery" at 10% (only once each until it charges again) and "Battery charged" when it is full (again only after you unplug it). When a Claude Code, Codex or Gemini CLI session finishes answering, you get "Done" with the icon and name of the assistant and the repo (turn it off in Settings › AI › Notices, "Tell me when it finishes"). When a quota (Claude 5 h and week, Codex 5 h and week, Gemini day) goes up a level, at the same moment it changes color on the pill, you get "Quota at N%" with the usage at that time, once per level and with the icon of the assistant, and "Quota renewed" when it is back to normal ("Warn about a high quota", in the same place). Codex and Gemini go up at 80% and 95%; Claude follows the pill's own rule, which turns critical at 90%, or earlier if the current pace would use up the window.
2. Volume changed, for 1.5 seconds, at the same level as the notification.
3. Screen recording, with the time and the Stop button (the island header also has Stop recording).
4. Permission request from Claude Code or Codex, with the command (up to 120 characters, in up to four lines), the file name or the address, the tool, the repository and the Deny and Allow once buttons (the oldest one, if there are several). It stays on the pill until it is decided, without disappearing after 5 seconds. With "Allow and deny from the pill" off in Settings › AI › Permissions, the request stays only in the terminal, right away, and the pill shows the session waiting.
5. Session waiting for permission with no request open through the island (always the case with Gemini CLI), with "Waiting on you", the step when there is one, and the Open button.
6. Confirmation of the decision ("Allowed once" or "Denied"), for 4 seconds, only when no other request is waiting. It applies to a decision made on the pill, on the AI tab or by shortcut; if it was made with the island open, the rest of the 4 seconds shows when it closes.
7. Something failed (see below), for 5 seconds when it starts.
8. Meeting soon, with the countdown and the Join button when the event has a Google Meet link (read from Evolution Data Server); without a link, the Open button goes to the Calendar.
9. GitHub alert ("frodo#42 has a conflict"), for 5 seconds, with the View button; several in the same cycle show the most important one and "N more PRs". The border and the icon circle follow the kind: red for conflict and CI, amber for requested changes, blue for review.
10. Music playing (on an MPRIS player or on the Frodo player of the Spotify tab), with a round cover, the title and a pause button.
11. AI session working, with the repo, the step (file or command) and the time, according to "AI activity" (On change, Always or Never).

### Something failed

Four sources, from the most to the least serious: GitHub disconnected (token refused, with GitHub turned on; never having run `gh auth login` does not count; it clears by itself on the next search after a new sign-in), Wi-Fi did not connect (NetworkManager failed to connect, with the reason; Wi-Fi you turned off does not count), Claude hook missing (Claude active, `~/.claude` exists and the hook is not installed) and Calendar not syncing (a GNOME Online Accounts account that needs attention). The failure first appears for 5 seconds in its priority position and then takes the place of the idle pill, with the time, until the condition ends; that way an old failure does not hide a meeting. Red for GitHub and Wi-Fi, amber for hook and calendar. Clicking opens the destination: GitHub tab, AI tab, General tab with the Wi-Fi panel open or Calendar tab.

Each destination shows a notice at the top with the explanation, the action that solves it and, once solved, a green line for a few seconds: GitHub (Reconnect account, which in `gh` mode opens a terminal with `gh auth login --web` and in token mode opens Settings › GitHub), AI (Install hook, which is also in Settings › AI › Claude Code), Wi-Fi (Type the password again and Forget the network, with confirmation, above the native list) and Calendar (Sign in again, which opens GNOME Online Accounts).

### Shortcuts for the permission request

With a permission request on the pill, Super+Shift+Y allows it once and Super+Shift+N denies it. While the pill is showing only the time in full screen, the request is not on screen, and the shortcuts do nothing. You can change both in Settings › General › Shortcuts (GSettings keys `allow-shortcut` and `deny-shortcut`). Right after the island opens on hover, the Allow once button is locked for 600 ms, so an accidental click does not let the tool through. On the AI tab, Allow once and Deny are also locked for 600 ms when a request appears or changes place in the list. On the pill, both are locked for 600 ms when the request appears, changes or comes back into view (when the island closes, for example) and when the `+N` chip comes or goes; the shortcuts do not have that lock.

| Notification                                                          | Permission request                                                       | Session working                                                          | GitHub alert                                                      |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| <img src="docs/pill-notification.png" alt="Pill with a notification"> | <img src="docs/pill-permission.png" alt="Pill with Deny and Allow once"> | <img src="docs/pill-claude.png" alt="Pill with the current Claude step"> | <img src="docs/pill-github.png" alt="Pill with a conflicting PR"> |

Clicking the pill during a notification opens its app (hovering does not open the island, to give you time to click); during a working AI session, it opens the AI tab. With no activity, it opens on the first visible tab (General by default).

In full screen (a video, a game) the pill and the sliver disappear; the pill only comes back for a permission request, the confirmation of the decision or an AI session waiting for approval (Claude Code, Codex and Gemini CLI). Every now and then (default: every 10 min, on the clock: 10:00, 10:10, 10:20) it comes back for a few seconds (default: 10 s) with only the time and a shrinking bar; the interval, the duration and the switch are in Settings › Pill › Full screen. Whether the top bar is visible or hidden, when a maximized or half-tiled window is visible on the monitor, even without focus, the pill turns into the sliver (hover or click it to open the island) and comes back over the window while it shows a notification, a permission request or the confirmation of the decision; "Always shown", in Settings › Pill, keeps the pill in place and does away with the sliver. Super+Shift+P switches between pill and sliver right away and shows the new mode in the GNOME on-screen notice (change it in Settings › General › Shortcuts, key `pill-mode-shortcut`). The island turns off the compositor's direct scanout, as GNOME does with banners and OSD, so the pill and the dock do not flicker over the app.

### Keyboard

With the island opened by shortcut or click, Tab, Shift+Tab and the arrows move through the controls, Enter activates and Esc closes. The focused control gets a ring, and the page scrolls to it. While the focus is on a control, "Collapse on its own when the mouse leaves" does not close the island. When changing a shortcut in Settings › General, the first Esc only cancels the change.

## Position

In Settings › Screen and position, the 3×3 grid puts the island at the top or at the bottom (left, center or right) or in the middle of one of the sides; the center of the screen is left out. In the middle of a side, the pill is vertical, with the items stacked, and the island opens centered on it. The sliver (with a maximized window or in full screen) comes out of the same edge the pill is on: top, bottom or side. The open island takes up at most 75% of the height of the work area and scrolls the rest; the header and the settings sidebar stay still while the content scrolls. The island always floats inside the work area of the monitor: at the top, right below the top bar (or touching the top, with the bar hidden); at the bottom, above the dock, opening upwards. In the corners it touches the edge of the screen; in the center, it sits 6 px away from it.

## Background

In Settings › Screen and position, "Background" chooses the style of the pill, the sliver and the island: Solid (black, the default), Frosted or Translucent. With the last two the background is translucent and what is behind it appears blurred: wallpaper and windows, with the rounded corners of the shape. In both, the blocks and controls inside the island are translucent too; Frosted blurs more and Translucent lets you see more of what is behind. With high contrast on in GNOME, the island is solid. The blur is Frodo's own and does not depend on Blur my Shell.

## Animations

State changes follow the iPhone's Dynamic Island. The pill changes size with a spring and swaps its content with a crossfade; volume, the Claude step and timers change in place, without flickering. When opening, the shape grows from the pill and the content appears inside it in the same frame, with a short fade and a slight zoom; when closing, the content blurs and the shape goes back to the pill. The tabs, the settings and the Wi-Fi, Bluetooth and audio submenus slide sideways, and so does switching the assistant, the period and the filter on the AI tab; the settings section comes in from above or below, the marker of the tab and of the segmented selectors and the height of the island follow along, the accordions and the details of a session open and close following the content that arrives later, and dismissed notifications slide out. Animated heights move in whole pixels, so the content next to them does not shake. While the Performance tab, the consumption on the AI tab, the GitHub PRs and the Spotify playlists load, a skeleton (pulsing lines) takes their place with the same height, and the open island does not jump when the data arrives. Inside the open island nothing bounces: everything slows down to a stop, without overshooting; only the pill uses a spring. Hover and click change color with a short transition.

With Reduced Motion on (GNOME Settings › Accessibility › Seeing), the pill, the island and its menus change instantly, without a restart; only the short color change on hover and click stays. With GNOME animations off (`gsettings set org.gnome.desktop.interface enable-animations false`), the color changes instantly too.

## License and credits

Frodo is distributed under **GPL-2.0-or-later**: version 2 of the GPL (`LICENSE`) or, at your option, any later version. It is the same license as GNOME Shell.

The logic of the Claude tab (reading the Claude Code credentials, renewing the token, usage windows, extra usage, pace and projection, subscription plan and profiles) was ported to TypeScript from [Claude Code Usage Monitor](https://github.com/dvdstelt/ClaudeCodeUsage), by Dennis van der Stelt, GPL-2.0-or-later. The credit ships in the package, in [`CREDITS.md`](CREDITS.md).

Icons: [Phosphor Icons](https://phosphoricons.com) (MIT). The Claude, Codex, Google and Spotify logos are trademarks of their owners and stay out of the extension package, in the [logo pack](#logos). Details in `../shared/icons/README.md`.
