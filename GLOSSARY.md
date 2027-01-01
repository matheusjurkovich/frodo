# Frodo

[Português](GLOSSARY.pt-BR.md)

A dynamic island for the desktop (GNOME Shell and macOS) for people who work with coding assistants in the terminal: it shows what is going on and what asks for action, without switching windows. The term in bold is the one in the UI; in parentheses come the name the code uses and, in italics, the Portuguese term, which the macOS app still shows on screen.

## The island

**Island** (`Island`, _ilha_):
Frodo's single surface, attached to an edge of the screen, which alternates between pill and open island.
_Avoid_: panel, window, popup

**Pill** (`Pill`, _pílula_):
The collapsed island: a narrow strip that shows the idle view or an activity.
_Avoid_: bar, closed (outside the key names already stored)

**Open island** (_ilha aberta_):
The expanded island, with header, tabs and settings.
_Avoid_: panel, drawer

**Sliver** (`tongue`, _lingueta_):
What stays visible of the island when a maximized window covers the pill; moving the pointer over it brings the pill back.
_Avoid_: handle, tab, tongue (outside the code)

**Cover** (`Cover`, `covered`, _cobertura_):
The state in which a maximized or full-screen window takes the place of the pill and hides it.
_Avoid_: occlusion

**Peek at the time** (`peek`, _espiada da hora_):
A short, periodic return of the pill, with only the time, while it is hidden by full screen.
_Avoid_: preview, flash

**Position** (`PillPosition`, _posição_):
One of the eight places where the island sits: top, middle of the sides or bottom, on the left, in the center or on the right.

**Background** (`SurfaceStyle`, _fundo_):
The look of the island surface: Solid (`solid`, _Sólido_), Frosted (`frosted`, _Fosco_) or Translucent (`clear`, _Translúcido_). Frosted and Translucent are the glass (`glass`).
_Avoid_: theme, transparency

**Tab** (`TabId`, _aba_):
A page of the open island: General (_Geral_), Calendar (_Calendário_), Workspaces (_Áreas de trabalho_), AI (_IA_), Notifications (_Notificações_), Performance (_Desempenho_), Mixer (_Mixer de volume_), GitHub or Spotify.

**Skeleton** (`Skeleton`, _esqueleto_):
Pulsing gray lines that take the place of a tab's content while it loads, with the same height, so that the open island does not jump when the data arrives.
_Avoid_: loading, spinner

**Language** (`Language`, `LanguageChoice`, _idioma_):
The language in which Frodo shows its texts. Automatic (`auto`) follows the language of the computer and falls back to English when Frodo does not speak it. Linux only.
_Avoid_: locale (it is the number and date format)

**Catalog** (`Catalog`, `t`, _catálogo_):
All the UI texts in one language.
_Avoid_: translation (it is the text, not the set), dictionary

## The pill

**Idle view** (`idle view`, _repouso_):
What the pill shows when there is no activity: the items the user chose.
_Avoid_: idle state, idle (which is a session status)

**Pill item** (`ClosedItem`, _item da pílula_):
A piece of data shown in the idle view: time, date, battery, RAM, a quota, notification count, GitHub alerts, media playing and the like.

**Media playing** (`ClosedItem` `media`, `pill-media`, _mídia tocando_):
The pill item for what is playing now in an MPRIS player (Spotify, YouTube Music and the like) or in the Frodo player (Soloist, through the Web API): the cover alone, with the song or with the album. It disappears when nothing is playing.
_Avoid_: music (it is the activity), player

**Pill mode** (`ClosedMode`, _modo da pílula_):
How the idle view arranges the items: minimal (`minimal`, _mínimo_), compact (`compact`, _compacto_) or rotating (`rotating`, _rotativo_, one text item at a time).

**Activity** (`PillActivity`, _atividade_):
Something that is going on and takes the place of the idle view: screen recording, permission request, session waiting, decision, failure, meeting, notification, GitHub alert, volume, session working or music.
_Avoid_: event, state

**Priority** (`ACTIVITY_KINDS`, _prioridade_):
The fixed order among the kinds of activity; the one with the highest priority takes the pill.

**State family** (`StateFamily`, on macOS, _família do estado_):
The color an activity asks for on the pill: danger, warning, info or ok; without a family, the pill stays neutral. The colors are in `DESIGN.md`.
_Avoid_: tone, level (that belongs to the quota), severity

**Queue** (`activity-queue`, `+N` chip, _fila_):
The activities waiting their turn behind the one on the pill.

**Failure** (`FaultKind`, _falha_):
A problem that keeps Frodo from working and has a button that solves it: invalid GitHub token, Wi-Fi down, missing hook or a calendar account asking for attention.
_Avoid_: error, alert, notice

## AI assistants

**Assistant** (`AiProvider`, _assistente_):
A coding CLI that Frodo follows: Claude Code, Codex or Gemini CLI. It can be turned on or off.
_Avoid_: agent, model; "provider" only in the code

**Session** (`SessionState`, _sessão_):
A conversation of an assistant in a directory, followed by the hook from start to end.
_Avoid_: 5-hour window (see **Quota window**), conversation

**Session status** (`SessionStatus`, _status da sessão_):
Working (`working`, _Trabalhando_), Waiting on you (`waiting`, _Aguardando você_, permission request open), Finished (`done`, _Concluída_) or Idle (`idle`, _Ociosa_). Finished becomes Idle after 30 min with no event.

**Step** (`step`, _passo_):
The short description of what the session is doing now (tool and target, "Thinking" (_Pensando_), "Compacting context" (_Compactando contexto_)).

**Hook** (`claude-session.sh`):
The script each assistant calls at every session event and that delivers the permission request to the island.

**Permission request** (`PendingRequest`, _pedido de permissão_):
A request from an assistant to use a tool, open while the hook that made it is alive.
_Avoid_: prompt, approval

**Decision** (`Decision`, `DecidedRequest`, _decisão_):
The user's answer to a permission request: allow once (`allow`, _permitir uma vez_; _Aprovar_ on the macOS AI tab) or deny (`deny`, _negar_).

**Alive marker** (`alive`, _marca de vivo_):
The file through which the extension tells the hook that the island decides permission requests. Without it (extension off, or "Allow and deny from the pill", `pill-decisions`, off), the hook does not wait and the request stays in the assistant's dialog.
_Avoid_: lock, heartbeat

**Claude profile** (`ClaudeProfile`, _perfil do Claude_):
A Claude Code account identified by its configuration folder; one of them is the active one.
_Avoid_: account, user

**Quota** (`Meter`, _cota_):
How much of an assistant's usage limit has already been spent, as a percentage, and when it resets.
_Avoid_: usage, limit, meter (outside the code)

**Quota window** (`UsageWindow`, `WindowRole`, _janela de cota_):
The period a quota measures: the 5-hour one (`session`), the weekly one (`weekly`) or the daily one (Gemini).
_Avoid_: session (see **Session**)

**Level** (`Level`, _nível_):
The severity of a quota: ok, warning (`warn`, _aviso_) or critical (`crit`, _crítico_).

**Consumption** (`ConsumptionSummary`, _consumo_):
The tokens spent by an assistant in a period (today, 7 or 30 days), by model, project and hour.
_Avoid_: usage, quota

**Transcript** (`transcript`, _transcrição_):
The on-disk record of a session, the source of consumption, model and context.

## GitHub

**Classified PR** (`ClassifiedPr`, `PrKind`, _PR classificado_):
One of the user's pull requests with what it asks for now: conflict, changes requested, failing CI, review requested or ready.

**GitHub alert** (`GitHubAlertKind`, _alerta do GitHub_):
A classified PR that asks the user for action (any kind but ready), not muted and of a kind turned on in the settings.
_Avoid_: notification, notice

**Mute** (`muted`, _silenciar_):
Taking a PR out of the alerts until the user turns its alerts back on or the PR leaves the list.

## Rest of the desktop

**Intercepted notification** (`InterceptedNotification`, _notificação interceptada_):
A notification from another app that Frodo captures from GNOME and shows on the pill and on the Notifications tab. **Close** (`closeNotification`, the X on the pill, _fechar_) only takes it off the pill; **dismiss** (`dismiss`, the X on the tab, _dispensar_) deletes it from GNOME.
_Avoid_: alert

**Frodo notice** (`*Alert`, `Notifier`, `GitHubNotifier`, _aviso do Frodo_):
A notification that Frodo itself sends to the system: a quota that went up a level or was renewed, session finished, new GitHub alert, high RAM, battery low or full.
_Avoid_: alert, notification (unqualified)

**Meeting** (`UpcomingMeeting`, _reunião_):
The next timed event in the calendar, shown on the pill a few minutes before, with Join (_Entrar_) when it has a link.
_Avoid_: event, appointment

**Loan** (`ActorLoan`, _empréstimo_):
Use, inside the island, of a native system control, returned to its original place when the island closes.

## The site

**Scene** (`scene`, _cena_):
A moment of the landing page: a sentence with its pill, a tab of the open island or the installation. Scrolling chooses the scene.
_Avoid_: section, slide

**Shape** (`shape`, _forma_):
The single black body that goes from scene to scene and receives the pill, the open island or the installation.
_Avoid_: card, container

## Open ambiguities

- **"Claude" names things that belong to the three assistants.** `ClaudeSessions`, the `claude-permission`, `claude-waiting` and `claude-working` activities, the `claude` tab (labeled "AI") and `claude-session.sh` itself also serve Codex and Gemini. Domain term: **Session**, **Permission request** and **AI** tab; "Claude" only for what belongs to Claude alone (profiles, quota through the OAuth API).
- **"Session" has two meanings.** An assistant's conversation (`SessionState`) and the 5-hour quota window (`WindowRole 'session'`, `claude-session` and `codex-session` items). The glossary fixes **Session** for the conversation and **Quota window** for the period.
- **"Alert" and "notice" cover four things.** GitHub alert (`github-alerts`), quota notice by notification (`QuotaAlerts`, `QuotaNotice`), battery notice (`battery-alert`) and finished-session notice (`done-alert`). Only the GitHub one is a concept in the UI; the others are **Frodo notices**.
- **"Level" has three scales.** `Level` (ok/warn/crit) of the quotas, `BatteryAlertLevel` (none/low/critical/full) and `VolumeLevel` (muted/low/medium/high).
- **Agenda, calendar and meeting.** The calendar account failure is called `agenda` in `FaultKind`, but the input that feeds it is `calendarAttention` and the feature is `meetings`; the tab is Calendar.
- **"Media" is an activity and an item.** The `media` activity (music, in the UI) takes the pill for a few seconds when a track starts; the `media` item (**Media playing**) stays in the idle view while it plays. Both read the same `MediaService`.
- **"Idle" has two uses.** `idle` is a session status (inactive) and also part of the name of the pill's idle view (`idle-view`).
- **"Closed" and "pill".** The stored keys say `closed-items` and `closed-mode`; the rest of the code and the UI say pill.
- **The `clear` background appears as Translucent** in the UI.
- **A finished session has three names.** `done` in the status, `finishedSessions` in the rule that detects the move from working to finished, and "Done" (_Pronto_) in the title of the notice.
- **Idle has two origins.** The hook says the session is inactive (`SessionStart`, `idle_prompt`), or the session finished more than 30 min ago (`displayStatus`). The UI does not tell them apart.
- **"Alarm" and "alert" for the same thing.** The RAM notice is `MemoryAlert` with the `memoryAlarm`/`#alarmed` state.
- **"Notice" has four uses in the code.** Quota notice text (`QuotaNotice`, on macOS `AlertNotice`, which also serves the finished session), how early the meeting shows up (`meeting-notice-minutes`), the battery notification tuple and a UI timer (`NOTICE_MS`).
- **"Surface" is a background and a set of actors.** `SurfaceStyle` is the **Background**; `island-surface.ts` is the set of actors of the island (background, panel, sliver, pill).
- **A quota has five names in the code.** `Meter`, `QuotaReading`, `UsageReading`, `QuotaItem` and `UsageSegment` talk about the same number; the UI says "Usage" (_Uso_) in the settings and "Consumption" (_Consumo_) for tokens.

### Differences between Linux and macOS

- **Activity priority.** The same order on both, except AI working, which comes before music on macOS.
- **GitHub.** macOS does not have the tab: only the GitHub alert on the pill and the token failure, with the `gh` sign-in (no token of its own, no scope per repository, no muting a PR and no notification), off by default.
- **Wi-Fi failure.** On Linux it is the connection that failed (NetworkManager); on macOS it is Wi-Fi on with no network at all (`NWPathMonitor`), because the system does not expose the attempt that failed. The calendar failure on macOS is denied calendar access.
- **Consumption period.** `today|7d|30d` on Linux, `today|week|month` on macOS.
- **Labels.** The Mixer tab is "Volume per app" on Linux and "Mixer de volume" on macOS; the 5-hour window is "Claude session" on Linux and "Claude · sessão" / "Codex · 5 h" on macOS; the screen section is `screen` on Linux and `display` on macOS.
