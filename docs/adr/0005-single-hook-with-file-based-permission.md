# One shell hook for the three assistants, with the permission decided through files

[Português](0005-single-hook-with-file-based-permission.pt-BR.md)

Claude Code, Codex and Gemini CLI call the same `shared/hooks/claude-session.sh` (the provider goes as an argument). It writes the state of each session to a file and, on `PermissionRequest`, writes `pending/<session>.<request>.json` and polls at a short interval for `decisions/<session>.<request>.json`, which the island writes when the user decides. The island shows the buttons only while the hook's `pid` is alive: dead hook, no request. With no decision in time, the hook exits silently and the assistant falls back to its own dialog.

Files and polling were chosen because they work the same on Linux and macOS, need no process or dependency (`inotifywait`, socket, D-Bus) and keep working when Frodo is off.

## Consequences

- One file per request, not per session: parallel requests (subagents) and other events of the same session do not break the wait.
- Gemini events are translated to the Claude names in the pure rule. Gemini does not accept a decision from the hook, so for it the pill only tells the user and offers Open.
- If the user answers in the assistant itself, the island finds out only at the next event of the session.
