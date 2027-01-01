---
name: Frodo
description: Dynamic island for the desktop. A black, dense island that only speaks when there is something to decide.
colors:
  accent: "#c7431a"
  island: "#0a0a0b"
  card: "#17171a"
  menu: "#1a1a1d"
  field: "#1f1f23"
  control: "#232327"
  control-hover: "#26262b"
  track: "#2a2a2f"
  track-strong: "#2f2f35"
  border: "#2e2e33"
  hover-strong: "#3a3a40"
  border-strong: "#3f3f46"
  outline-dashed: "#52525b"
  text-selected: "#fafafa"
  text: "#f4f4f5"
  text-soft: "#e4e4e7"
  text-secondary: "#d4d4d8"
  text-meta: "#a1a1aa"
  text-past: "#8b8b94"
  text-off: "#71717a"
  white: "#ffffff"
  danger-text: "#fca5a5"
  danger-strong: "#f87171"
  danger-title: "#fde2e2"
  danger-bg: "#2a1414"
  danger-bg-hover: "#351a1a"
  danger-bg-strong: "#3a1c1c"
  danger-border: "#5c1d1d"
  danger-fill: "#b42318"
  danger-fill-hover: "#c8321f"
  warn-text: "#fbbf24"
  warn-strong: "#f59e0b"
  warn-title: "#fde68a"
  warn-bg: "#241c08"
  warn-bg-box: "#2a220a"
  warn-bg-strong: "#3a2c0a"
  warn-border: "#5c4410"
  warn-ink: "#1a1405"
  ok-text: "#86efac"
  ok-strong: "#4ade80"
  ok-fill: "#1e7a45"
  ok-border: "#1f5c3a"
  ok-bg: "#0f2a1c"
  info-text: "#8ab4f8"
  info-bg: "#1a2740"
  info-border: "#2c4370"
  claude: "#d97757"
  claude-bg: "#2a1a14"
  claude-sonnet: "#f4c7b5"
  claude-haiku: "#a8553a"
  codex: "#3dbe9c"
  codex-bg: "#0f2a24"
  codex-pill-bg: "#12261f"
  codex-mini: "#1f8a6e"
  codex-light: "#a7e8d6"
  gemini: "#8ab4f8"
  gemini-pill-bg: "#1a2130"
  gemini-flash: "#4a7fd8"
  google: "#4285f4"
  wallpaper: "#2b0b23"
  slot-blue: "#1f6fb2"
  slot-orange: "#b4441e"
  slot-purple: "#5b2a6e"
  slot-green: "#2f6b4f"
  overlay-hairline: "rgba(255, 255, 255, 0.04)"
  overlay-faint: "rgba(255, 255, 255, 0.05)"
  overlay-subtle: "rgba(255, 255, 255, 0.06)"
  overlay-border: "rgba(255, 255, 255, 0.08)"
  overlay-hover: "rgba(255, 255, 255, 0.1)"
  overlay-tongue: "rgba(255, 255, 255, 0.12)"
  overlay-strong: "rgba(255, 255, 255, 0.14)"
  overlay-active: "rgba(255, 255, 255, 0.15)"
  overlay-switch-hover: "rgba(255, 255, 255, 0.2)"
  overlay-marker: "rgba(255, 255, 255, 0.85)"
  shade-faint: "rgba(0, 0, 0, 0.05)"
  shade-soft: "rgba(0, 0, 0, 0.1)"
  shade-pressed: "rgba(0, 0, 0, 0.2)"
  shade-shadow: "rgba(0, 0, 0, 0.45)"
  shade-pill: "rgba(0, 0, 0, 0.35)"
  shade-island: "rgba(0, 0, 0, 0.5)"
  frosted: "rgba(10, 10, 11, 0.72)"
  clear: "rgba(10, 10, 11, 0.42)"
  clear-card: "rgba(23, 23, 26, 0.25)"
  clear-control: "rgba(31, 31, 35, 0.45)"
  clear-tongue-hover: "rgba(38, 38, 43, 0.72)"
typography:
  caption:
    fontFamily: "Ubuntu, sans-serif"
    fontSize: "12px"
    fontWeight: 400
  label:
    fontFamily: "Ubuntu, sans-serif"
    fontSize: "12px"
    fontWeight: 500
  body:
    fontFamily: "Ubuntu, sans-serif"
    fontSize: "14px"
    fontWeight: 400
  body-strong:
    fontFamily: "Ubuntu, sans-serif"
    fontSize: "14px"
    fontWeight: 500
  title:
    fontFamily: "Ubuntu, sans-serif"
    fontSize: "18px"
    fontWeight: 500
  display:
    fontFamily: "Ubuntu, sans-serif"
    fontSize: "24px"
    fontWeight: 500
  mono:
    fontFamily: "Ubuntu Mono, monospace"
    fontSize: "12px"
    fontWeight: 400
  mono-body:
    fontFamily: "Ubuntu Mono, monospace"
    fontSize: "14px"
    fontWeight: 400
rounded:
  none: "0"
  hairline: "1px"
  bar: "2px"
  thumb: "4px"
  kbd: "6px"
  tile-24: "7px"
  tile-28: "8px"
  tile-32: "9px"
  control: "10px"
  row: "12px"
  item: "14px"
  card: "18px"
  pill-tall: "24px"
  island: "28px"
  full: "999px"
spacing:
  xxs: "2px"
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "10px"
  xl: "12px"
  xxl: "14px"
  section: "16px"
components:
  island:
    backgroundColor: "{colors.island}"
    rounded: "{rounded.island}"
    padding: "10px"
    width: "900px"
  header:
    height: "44px"
    padding: "0 4px 0 12px"
  pill:
    backgroundColor: "{colors.island}"
    textColor: "{colors.text}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.full}"
    height: "40px"
  card:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.card}"
    padding: "14px 16px"
  item:
    backgroundColor: "{colors.field}"
    rounded: "{rounded.item}"
    padding: "12px 14px"
  row:
    rounded: "{rounded.row}"
    height: "44px"
  tab:
    textColor: "{colors.text-meta}"
    typography: "{typography.body}"
    rounded: "{rounded.full}"
    height: "36px"
  tab-selected:
    backgroundColor: "{colors.control-hover}"
    textColor: "{colors.text-selected}"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.white}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.full}"
    height: "36px"
    padding: "0 14px"
  button-control:
    backgroundColor: "{colors.control}"
    textColor: "{colors.text-soft}"
    rounded: "{rounded.full}"
    height: "36px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.text-soft}"
    rounded: "{rounded.full}"
    height: "36px"
  button-light:
    backgroundColor: "{colors.text}"
    textColor: "{colors.island}"
    rounded: "{rounded.full}"
    height: "36px"
  button-danger:
    backgroundColor: "{colors.danger-bg}"
    textColor: "{colors.danger-text}"
    rounded: "{rounded.full}"
    height: "36px"
  button-danger-confirm:
    backgroundColor: "{colors.danger-fill}"
    textColor: "{colors.white}"
    rounded: "{rounded.full}"
    height: "32px"
  button-allow:
    backgroundColor: "{colors.warn-text}"
    textColor: "{colors.warn-ink}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.full}"
    height: "36px"
  chip-neutral:
    backgroundColor: "{colors.control}"
    textColor: "{colors.text-meta}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
  chip-counter:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.white}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    height: "18px"
  switch:
    backgroundColor: "{colors.border-strong}"
    rounded: "{rounded.full}"
    width: "44px"
    height: "26px"
  entry:
    backgroundColor: "{colors.field}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    height: "36px"
  kbd:
    backgroundColor: "{colors.control}"
    textColor: "{colors.text-soft}"
    typography: "{typography.mono-body}"
    rounded: "{rounded.kbd}"
  fault-banner-danger:
    backgroundColor: "{colors.danger-bg}"
    textColor: "{colors.danger-title}"
    rounded: "{rounded.item}"
  fault-banner-warn:
    backgroundColor: "{colors.warn-bg}"
    textColor: "{colors.warn-title}"
    rounded: "{rounded.item}"
---

# Design system: Frodo

[Português](DESIGN.pt-BR.md)

Single source for Frodo's screens and components. It applies to the design canvas, to the Linux extension (`linux/stylesheet.css`) and
to the macOS app, which replicates these values. The tokens are normative and live only in the YAML header of this file, which is the one
the tests read; the text explains how to apply them.
`linux/tools/design-tokens.test.sh` (inside `npm run check`) fails if `stylesheet.css` uses a color, font size or radius that is not
here, and `DesignTokensTests` (`macos/Tests/FrodoPlatformTests`) does the same with `Theme.swift`. A new value goes into this file first,
with a named role, and only then into the CSS, `Theme.swift` or the canvas.

## Overview

**North star: "The island that only speaks when it needs to."**

A black, rounded and dense surface attached to the top of the screen. It competes with the user's work, so the default is silence:
layered zinc grays, small and precise text, and color only when it carries meaning. The highlight color comes from the system
(`-st-accent-color` on GNOME, `controlAccentColor` on macOS; the canvas uses `#c7431a` as an example) and marks what is on or the main
action. Red, amber, green and blue are states, never decoration. Claude, Codex and Gemini have their own colors because the user
recognizes the provider before reading the name.

The mode is Operate: the person opens, decides and closes. High density, patterns already known (tabs, switches, lists), no ornament.

**Characteristics:**

- A black island (`island`) with cards one tone above (`card`) and items one more tone above (`field`, `control`).
- Short text scale: 12, 14, 18 and 24 px, in Ubuntu; Ubuntu Mono for code, path, pid, shortcut and table numbers.
- Everything clickable and standalone (button, tab, chip, switch) is fully round (`full`).
- State always with text next to the color: "Conflict", "Waiting on you", "Failed".

## Colors

Dark zinc in short steps, one system highlight and four state families, each with text, background and border.

### Primary

- **System highlight** (`-st-accent-color`; example `#c7431a`): a switch or tile that is on, a selected tab or day with a fill, the main
  button of the screen (View conflicts on GitHub, Review now, View CI logs), chip counter.
  Text on it uses `-st-accent-fg-color`. Variations come from `st-mix` and `st-transparentize` on the highlight itself, never from a
  fixed hex.

### Neutral

- **Island** (`#0a0a0b`): background of the island and of the pill.
- **Card** (`#17171a`): blocks inside the island (Sessions, Pull requests, settings list, calendar month).
- **Menu** (`#1a1a1d`): menus and dialogs that float over the island (power, power-off confirmation).
- **Field** (`#1f1f23`) and **Control** (`#232327`): items inside a card, text entry, `control` button, neutral chip.
- **Control hover** (`#26262b`): selected tab and side menu item, item hover (`field`). The hover of a control (`#232327`) goes up to
  `track-strong` (`#2f2f35`), because one step less cannot be seen.
- **Track** (`#2a2a2f`, `#2f2f35`): background of a progress bar; on the slider, the empty part is `#2f2f35`, never white.
- **Border** (`#2e2e33`, `#3f3f46`) and **dashed** (`#52525b`): outline of an entry, of a switch that is off, of "Add" and of the empty drop area. On Linux, St
  draws `dashed` as a solid line; only the empty drop area is really dashed.
- **Text**: `#fafafa` selected, `#f4f4f5` main, `#e4e4e7` on a button, `#d4d4d8` secondary, `#a1a1aa` meta, `#8b8b94` past day,
  `#71717a` off.

### States

- **Danger**: text `#fca5a5`, title `#fde2e2`, background `#2a1414` (hover `#351a1a`, strong `#3a1c1c`), border `#5c1d1d`, confirmation
  fill `#b42318` (hover `#c8321f`). Failure, conflict, CI failed, Deny, Power off, End.
- **Warning**: text `#fbbf24` (strong `#f59e0b`), title `#fde68a`, background `#241c08` / `#2a220a` / `#3a2c0a`, border `#5c4410`.
  Waiting on you, changes requested, missing hook, calendar not syncing.
- **Ok**: text `#86efac` (strong `#4ade80`), fill `#1e7a45`, border `#1f5c3a`, background `#0f2a1c`. Connected, Finished, checks passing,
  Ready to merge.
- **Info**: text `#8ab4f8`, background `#1a2740`, border `#2c4370`. Meeting, PR to review.

### Brand

- **Claude** `#d97757` on `#2a1a14` (models: Sonnet `#f4c7b5`, Haiku `#a8553a`, Opus uses `#d97757` itself).
- **Codex** `#3dbe9c` on `#0f2a24` (pill `#12261f`; models `#1f8a6e`, `#a7e8d6`).
- **Gemini** `#8ab4f8` on `#1a2740` (pill `#1a2130`; Flash `#4a7fd8`).
- **Google** `#4285f4`, only in the integration icon.
- **Workspace thumbnails**: `#1f6fb2`, `#b4441e`, `#5b2a6e`, `#2f6b4f`, `#1e7a45` on the `#2b0b23` wallpaper.

### Rules

**The scarce highlight rule.** A screen has at most one main button with the highlight. The others are `control` or `ghost`. Tiles and
switches that are on are state, not a call to action, and do not count.

**The banner rule.** Inside a failure banner (danger or warning background) the button that solves it is `light` (white), and the secondary
one is an outline. The orange highlight does not go on a red or amber background.

**The named state rule.** A state color never appears alone: always next to a text ("Conflict", "Failed") or to an icon with an accessible
name.

**The transparency rule.** Frosted and Translucent are glass: the frame of the pill, of the sliver and of the island becomes `frosted` or
`clear`, and in both the blocks and controls inside become `clear-card` and `clear-control` (hover and selected, `overlay-*`). Frosted
blurs more (radius 40, brightness 0.6); Translucent blurs less and darkens more (radius 20, brightness 0.32), so that secondary text keeps
4.5:1 on a white wallpaper. An "on" state (tile, button, active icon) keeps the highlight. With the system high contrast on, Solid
applies. Do not invent another opacity; `linux/tools/glass.test.js` rejects an opaque background without a glass version.

## Typography

**Font:** Ubuntu (400, 500, 700), with `sans-serif` as fallback.
**Mono:** Ubuntu Mono, for code, command, path, pid, shortcut (`kbd`), line count (+214 −38) and table numbers.

**Character:** the system's own font, undisguised. Hierarchy comes from size and from weight 500, never from color alone. Weight 700 only
in a monogram, a number badge and on today's date.

**The thinner cut rule.** The weights in this file are those of the canvas, which uses Ubuntu from Google Fonts. The system's variable
Ubuntu is drawn thinner: its 500 has the ink and the width of Google's 400. So `stylesheet.css` goes up one step: 400 becomes 500 and 500
becomes 600 (700 stays 700). Mono does not change: Ubuntu Mono is always 400.

### Hierarchy

- **Display** (500, 24px): large meter number (CPU 38%, Memory 9.4 GB). Always `tnum`.
- **Title** (500, 18px): header clock, page and section title (Sessions, Pull requests, Settings, Wi-Fi, calendar month).
- **Body strong** (500, 14px): item name (session, PR, app, notification), pill text, buttons.
- **Body** (400, 14px): label of a settings row, item text, tabs.
- **Label** (500, 12px): title of a settings group (Behavior, Shortcuts), title of a small card, chip.
- **Caption** (400, 12px): header date, metadata (Claude · Sonnet 5.5 · 22 min), hint below a row, column header, footnote, counter.

### Rules

**The four sizes rule.** Only 12, 14, 18 and 24 px exist. If a text seems not to fit any of them, the problem is the hierarchy of the
screen, not the scale.

**The number that does not dance rule.** Clock, percentage, count and time use `font-feature-settings: 'tnum'` (or `tabular-nums` on the
canvas). The large meter number is Ubuntu, not Mono; Mono is for tables and code.

**The interval rule.** A time interval uses an en dash with spaces: `11:00 – 11:30`.

## Layout

- Island 900px wide (878px of content + border), 10px `padding`, 44px header.
- Card grid with 10px between cards; inside a card, `padding` 14px 16px and 10px between children.
- Spacing rhythm: 2, 4, 6, 8, 10, 12, 14 and 16 px. 2px between title line and meta; 6px between icon and button text; 8px between buttons;
  10px between list items; 16px between groups. Exceptions: 3px of slack inside a track (segmented, switch), 18px to the left of a pill that
  starts with text, 24px or more around an empty state, and an indent equal to the icon width plus its gap.
- Clickable rows are at least 36px high; menu items, 44px; settings rows, 56px (a fixed 36px child plus 10px above and below, never
  `min-height` in St) and they grow with the hint.
- More space above a group title than below it.
- The island shows no scrollbar. A page taller than it fades out in the last 24px, and the fade goes away at the end of the scroll.
- The collapsed pill is 40px high on the outside (38px of content plus a 1px border above and below); with an action button, 48px; a
  notification grows and uses `pill-tall`.

## Elevation & Depth

Depth through tonal layers, not shadow. Each level is one zinc step above the previous one: island, card, item, control. The only shadow
is that of the island itself and of floating menus, which detach from the desktop.

- **Island** (`0 24px 60px rgba(0, 0, 0, 0.5)` on the canvas; on GNOME, the theme's shadow): separates the island from the windows.
- **Pill in activity** (`0 8px 24px rgba(0, 0, 0, 0.35)` on the canvas): pill expanded with a notification or a decision.
- **Floating menu** (`0 16px 40px rgba(0, 0, 0, 0.5)`): power menu and power-off confirmation over the island.
- **Dragging** (`0 6px 18px rgba(0, 0, 0, 0.45)`): an item or row while it is dragged to reorder.
- **Glass border** (`1px solid rgba(255, 255, 255, 0.08)`): outline of the island and of the pill, so they do not vanish on a dark
  wallpaper.

## Shapes

Round, nested shapes: the inner radius is the outer one minus the spacing.

- `island` 28px: the island. `card` 18px: cards and quick tiles inside it (28 − 10 of padding).
- `item` 14px: items inside a card (session, PR, notification, failure banner). `row` 12px: menu rows and items, calendar day, meters.
  `control` 10px: text entry, 32px app icon, pill item in the settings.
- `tile-32` 9px, `tile-28` 8px and `tile-24` 7px: provider, app and integration tiles (about 0.28 of the side).
  `kbd` 6px: shortcut, handle, item number.
- `full` 999px: everything round from end to end (button, tab, chip, counter, switch, track, dot, avatar, pill).
  In the St CSS write `999px`; on the canvas, half the height on tracks gives the same drawing.
- `bar` 2px and `hairline` 1px: 3px-wide chart bars. `thumb` 4px: windows in the workspace thumbnails.

## Components

Each component exists as a class in `linux/stylesheet.css` and as a factory in `linux/src/shared/ui/` (`buttons.ts`, `card.ts`,
`layout.ts`). A new screen is assembled with them before a new class is created.

### Buttons (`.frodo-button` + variant, `textButton`, `iconButton`)

36px high, `full`, Body strong, 16px icon with a 6px gap. In an inline confirmation, 32px with the same text. Compact version: 32px, Label
(12px, 500), padding 0 12px, only inside a list item (session actions, app on the microphone) and in the header of the Notifications tab.
Icon-only button: 36px standalone, 32px in a card and inside a row (refresh, account gear, dismiss), 24px over an app icon, 40px and 48px in
the media controls.

- **primary**: system highlight. One per screen.
- **control**: `control` background. Secondary action with weight (Change, Copy, Add).
- **ghost**: transparent, `overlay-border` on hover. Actions of lesser weight (Collapse island, close a notification, Cancel in the
  confirmation).
- **light**: white on black. Action that solves a failure banner.
- **allow**: solid amber (`warn-text` with `warn-ink` text). Only "Allow once" in the permission request open on the AI tab, where the
  decision is the main action. On the pill, the same button comes as an amber outline, in Solid and on glass, so as not to compete with
  the rest of the screen.
- **danger**: `danger-bg` background, `danger-text` text. Action that interrupts something in progress (Stop recording).
- **danger-confirm**: `danger-fill`, white text. Only inside the confirmation, on the button that carries it out.

States: hover one step above, pressed one more (`overlay-strong` on `control` and `ghost`), focus with a 2px inner ring of the highlight
(`inset 0 0 0 2px`; white over a highlight or amber background), disabled with `text-off` text. St does not draw an inner shadow on a
transparent background: a control without a background (tab, `ghost`, row, slider) gets `overlay-hairline` on focus, and
`linux/tools/focus.test.js` rejects a ring without a background.

### Tabs (`.frodo-tab`)

36px, `full`, Body. Selected: `control-hover` background, `text-selected` text. With up to five tabs, all of them show the name; with more,
only the selected one (the others keep only the icon and the counter). Counter: 18px `chip-counter`; amber when the AI is waiting on you, red
when GitHub has an alert, gray for notifications.

### Card (`.frodo-card`, `card`, `cardTitle`)

`card` background, 18px radius, padding 14px 16px. The title of a small card is Label; the title of a large section is Title, with a summary
in Caption aligned to the right ("8 sessions · 4 working", "Updated 2 min ago").

### List item (session, PR, notification, app)

`field` background, 14px radius, padding 12px 14px. Line 1 in Body strong, line 2 in Caption meta, line 3 in Body. Status on the right in
Caption with the color of the state. It expands in place (caret), without opening a new screen.

### Settings row

Inside a card, separated by a 1px `control` line. Label in Body, hint in Caption meta, control on the right (switch, segmented, `kbd` +
Change). Groups with a Label title above the card, which says what is inside and does not repeat the section.
A rejected field gets a `danger-strong` border and, right below, the sentence on what to fix in Caption `danger-text`; both go away on
typing.

### Switch (`.frodo-switch`)

44 × 26px, `full`. Off: `border-strong`; on: highlight; 20px white knob.

### Segmented (`.frodo-segmented`)

`field` track with 3px of slack, 28px item in Caption, selected `track-strong` with `text-selected` text.

### Filters (`.frodo-filters`)

Loose 32px pills in Caption with 6px between them, `control` background and `text-secondary` text; the selected one is `text` with `island`
text. The count comes right after the name (All 8).

### Chips

Label (12px, 500), `full`, padding 1px 8px. Neutral (`control`/`text-meta`), highlight (highlight at 15% with light text), state (background
and text of the state family).

### Failure banner (`.frodo-fault-banner`)

At the top of the affected tab. Background and border of the family (danger or warning), icon in a 32px circle, title in Body strong with the
title color of the family, explanation in Caption, `light` (solves it) and outline (alternative) buttons. It always says what happened and
what the way out is.

### Inline confirmation

A destructive action is confirmed in the item itself, never in a modal: `danger-bg` strip with a `danger-border` border, question in Body,
"Cancel" (`ghost`) and the verb (`danger-confirm`) as buttons.

### General subpanel

Header with a round 36px back button (arrow) and title in Title. List of options in 44px rows, the chosen one marked by the highlight check.
On Linux the list and the footer are those of GNOME's native menu: the footer is a 44px row set apart by a line (All networks, Sound
settings).

### Pill (`.frodo-pill`)

40px (48px with an action), `full`, `island` background, Body strong, second line in Caption 2px below. States follow the priority in the
README; the border is that of the state family: recording, serious failure, conflict and CI in danger; permission, waiting, changes
requested and minor failure in warning; meeting and PR to review in info; allowed in ok. An action inside it is 36px high and uses the
outline of the family (Deny with a danger border, Allow once with a warning border). The state icon comes in a 32px circle (28px for AI
working, 36px for media). The permission request breaks the command, in Mono, into up to four 320px lines (120 characters; the rest becomes an
ellipsis) and uses `pill-tall`; with one line it stays at 48px. The second line says the tool and the repository.
A confirmation fits on one line, with the command in Mono and the repository beside it. The queue shows `+N` in `chip-neutral` with
`text-soft` text, to keep 4.5:1 on glass. Idle view values (quota, RAM, counts) are in Caption `text-secondary`; time and date, in 14px. A
quota in warning or critical also colors the number (`warn-text`, `danger-text`), one weight above. In Rotating, the text has a minimum width
of 68px, which covers battery, RAM and session quota without moving the clock; the weekly quota and the Gemini one still widen it.
An item with an icon (RAM, notifications, GitHub) uses a 16px icon 4px from the value. Media playing: 22px cover with `kbd` radius (without a
cover, a music note over `ok-fill`) and the caption in `text-secondary`, cut with an ellipsis.

### Connection screen (`.frodo-gate`, `gate`)

When the tab has no account or data (GitHub and Spotify), a block centered in the card explains what is missing: 28px icon in a 56px block
(`control`, `item` radius), title in Title, one or two sentences in Body `text-secondary` and the buttons. Only one is `primary`, the one that
solves it right there; the other is `control`. Padding 48px 24px 56px and 12px between children. Offline, it has no button.

### Skeleton (`.frodo-skeleton`, `Skeleton`)

While a tab loads, lines in the shape of the final content take its place with the same height: a square block (the icon or the cover of the
row) and two 10px bars, one of them short. Blocks in `overlay-subtle`, `thumb` radius (the square block with the radius of the tile of its
size). The column pulses its opacity only while it is visible; with animations off or Reduced Motion on, it stays still.

## Site

The landing page (`site/`) shows the pill and the island with the tokens above, without exception. What belongs only to the page:

- **Font:** Google Sans Flex with `ROND` 100, in two fixed-weight files: 480 with `opsz` 120 for sentences and titles, 440 with `opsz` 17
  for the rest. The "Frodo" wordmark is a drawing (`site/icons/frodo.svg`): weight 620, `wdth` 130. Ubuntu stays inside the island.
- **Japanese and Korean:** the letters use the system font (Google Sans Flex does not have these characters), without the negative spacing
  of the titles. The sentence breaks only where the text marks it: `<wbr>` in Japanese, a space in Korean.
- **Language menu:** list in `card` with `white` text and a 24px radius; current item in `control`, 16px radius.
- **Scene background:** the color of the state shown. Request `#fbbf24`, conflict `#fca5a5`, music and allowed `#86efac`, meeting `#8ab4f8`,
  quotas `#e88f70` (a lighter Claude, so that black text passes 4.5:1) and paper `#f1f1f3`.
- **Deep tone of each scene**, used only in the shadow of the shape and in the bottom corner of the background: `#8a4b00`, `#8f1d2c`,
  `#0c6b52`, `#28409c`, `#83280f` and `#3f3f46`, in the same order.
- **Two-tone text:** the first part of the sentence in `island`, the second in the same color at 62%.
- **Motion:** the shape bounces only when it becomes a pill (stiffness 190, damping 19); for the open island and the installation, 130 and 23,
  without overshooting the target. The new background spreads out from the shape.
- **Color picker:** the example `accent` and the other GNOME accent colors: blue `#3584e4`, teal `#2190a4`, green `#3a944a`, yellow `#c88800`,
  red `#e62d42`, pink `#d56199`, purple `#9141ac` and slate `#6f8396`. Text on them in `island`, except on orange and purple, which take
  `white`.
- **Depth of the shape:** besides the border of the state family, a shadow tinted by the deep tone of the scene and 1px of light at the top.

## Do's and Don'ts

**Do**

- Assemble a new screen with `card`, `contentButton`, `textButton`, `chip` and `islandMenu` before writing new CSS.
- Use the system highlight for what is on or for the main action, and only that.
- Write the state as text next to the color.
- Confirm a destructive action in the item itself.
- Put a new value in this file first; `design-tokens.test.sh` rejects what is not here.

**Don't**

- Do not use 13, 15, 16, 20 or 22 px fonts. The scale is 12, 14, 18, 24.
- Do not use a fixed hex for the highlight; GNOME and macOS change the color.
- Do not put a shadow on a card or item; depth is tone.
- Do not use a colored side border to mark state.
- Do not open a modal to confirm something that fits in the row.
- Do not use Mono as a "technical" ornament; only for code, path, pid, shortcut and table numbers.
