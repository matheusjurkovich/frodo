#!/bin/sh
set -eu
DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$DIR/../.." && pwd)"
if [ $# -eq 0 ]; then
    for language in en pt; do sh "$0" "$language"; done
    exit
fi
set -a
. "$DIR/samples/$1.sh"
set +a
OUT="$ROOT/$IMAGES"
HEADLESS_LIB="$ROOT/tools/headless.sh"
. "$HEADLESS_LIB"
headless_prepare "$ROOT"
mkdir -p "$TMP/frames" "$OUT" "$TMP/data/frodo"
cp -r "$ROOT/.build/logos" "$TMP/data/frodo/icons"
cp -r "$DIR/probe" "$TMP/data/gnome-shell/extensions/probe@frodo"

ROLLOUTS="$TMP/.codex/sessions/$(date +%Y/%m/%d)"
mkdir -p "$ROLLOUTS"
NOW="$(date -u +%Y-%m-%dT%H:%M:%S.000Z)"
cat > "$ROLLOUTS/rollout-demo.jsonl" << JSON
{"timestamp":"$NOW","type":"session_meta","payload":{"id":"demo","cwd":"/home/demo/site"}}
{"timestamp":"$NOW","type":"turn_context","payload":{"model":"gpt-5-codex"}}
{"timestamp":"$NOW","type":"event_msg","payload":{"type":"token_count","info":{"total_token_usage":{"total_tokens":182000},"last_token_usage":{"input_tokens":150000,"cached_input_tokens":90000,"output_tokens":32000},"model_context_window":272000},"rate_limits":{"plan_type":"plus","primary":{"used_percent":42,"window_minutes":300,"resets_at":$(($(date +%s) + 7200))},"secondary":{"used_percent":18,"window_minutes":10080,"resets_at":$(($(date +%s) + 300000))}}}}
JSON

mkdir -p "$TMP/.claude"
cat > "$TMP/.claude/.credentials.json" << JSON
{"claudeAiOauth":{"accessToken":"demo","refreshToken":"demo","expiresAt":$(($(date +%s) * 1000 + 86400000)),"subscriptionType":"max","rateLimitTier":"default_claude_max_5x"}}
JSON
printf '{"hooks":{"Stop":[{"hooks":[{"type":"command","command":"claude-session.sh"}]}]}}\n' > "$TMP/.claude/settings.json"

python3 - "$TMP/.gemini/tmp/site/chats" << 'PY'
import json
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

now = datetime.now(timezone.utc)
at = lambda seconds: (now - timedelta(seconds=seconds)).isoformat()
tokens = {'input': 4200, 'output': 310, 'cached': 2600, 'thoughts': 90, 'tool': 0, 'total': 4600}
messages = [
    {'id': f'g{i}', 'timestamp': at(120 + i * 5), 'type': 'gemini', 'model': 'gemini-3.1-pro-preview', 'tokens': tokens}
    for i in range(210)
]
chats = Path(sys.argv[1])
chats.mkdir(parents=True)
session = {'sessionId': 'demo', 'projectHash': 'site', 'startTime': at(1200), 'lastUpdated': at(120), 'messages': messages}
(chats / 'session-demo.json').write_text(json.dumps(session))
PY

printf '%s kB\n' 'MemTotal: 16252928' 'MemFree: 5242880' 'MemAvailable: 9437184' 'SwapTotal: 8388608' 'SwapFree: 8388608' > "$TMP/meminfo"

CALENDAR="$TMP/data/evolution/calendar/system"
mkdir -p "$CALENDAR"
at() { date -d "$1" +%Y%m%dT%H%M00; }
cat > "$CALENDAR/calendar.ics" << ICS
BEGIN:VCALENDAR
VERSION:2.0
PRODID:frodo-screenshots
BEGIN:VEVENT
UID:daily
DTSTART:$(at '+4 min')
DTEND:$(at '+34 min')
SUMMARY:$SAMPLE_DAILY
DESCRIPTION:https://meet.google.com/abc-defg-hij
END:VEVENT
BEGIN:VEVENT
UID:design
DTSTART:$(at '+2 hour')
DTEND:$(at '+3 hour')
SUMMARY:$SAMPLE_REVIEW
END:VEVENT
END:VCALENDAR
ICS

mkdir -p "$TMP/config/gh"
printf 'github.com:\n    oauth_token: gho_demo\n    user: demo\n' > "$TMP/config/gh/hosts.yml"
FAKE_PORT=18765
python3 "$DIR/fake-api.py" "$FAKE_PORT" &
FAKE_SERVER=$!

cat > "$TMP/inner.sh" << 'INNER'
. "$HEADLESS_LIB"
headless_start_shell --headless --virtual-monitor 1440x900
gnome-extensions enable probe@frodo
gnome-extensions enable "$EXTENSION_ID"
sleep 4

ev() {
    gdbus call --session --dest org.gnome.Shell --object-path /org/gnome/Shell --method org.gnome.Shell.Eval "$1" | sed -n "s/^(true, '\"\{0,1\}\([^\"']*\)\"\{0,1\}')$/\1/p"
}
shot() {
    set -- "$1" $(ev "probe.box('$2', $3)")
    gdbus call --session --dest org.gnome.Shell --object-path /org/gnome/Shell/Screenshot --method org.gnome.Shell.Screenshot.ScreenshotArea \
        "$2" "$3" "$4" "$5" false "$OUT/$1.png" > /dev/null
}
press() {
    ev "probe.press(probe.t.$1)" > /dev/null
}
tab() {
    ev "probe.openTab('$1')" > /dev/null
    sleep 1.5
}
hook() {
    printf '%s' "$1" | env CLAUDE_PID="$AGENT" sh "$ROOT/dist/hooks/claude-session.sh"
}
working() {
    hook "{\"session_id\":\"frodo\",\"cwd\":\"/home/demo/frodo\",\"hook_event_name\":\"PreToolUse\",\"tool_name\":\"Bash\",\"tool_input\":{\"command\":\"$1\"}}"
}

ask() {
    hook "{\"session_id\":\"frodo\",\"cwd\":\"/home/demo/frodo\",\"hook_event_name\":\"PermissionRequest\",\"tool_name\":\"Bash\",\"tool_input\":{\"command\":\"$1\"}}"
}

sleep 600 &
AGENT=$!
gjs -m "$DIR/mpris.js" "$DIR/cover.png" "$SAMPLE_TRACK" "$SAMPLE_ARTIST" "$SAMPLE_ALBUM" &
PLAYER=$!
hook "{\"session_id\":\"frodo\",\"cwd\":\"/home/demo/frodo\",\"hook_event_name\":\"UserPromptSubmit\",\"prompt\":\"$SAMPLE_PROMPT\"}"
hook "{\"session_id\":\"api\",\"cwd\":\"/home/demo/api\",\"hook_event_name\":\"UserPromptSubmit\",\"prompt\":\"$SAMPLE_OTHER_PROMPT\"}"
hook '{"session_id":"api","cwd":"/home/demo/api","hook_event_name":"Stop"}'
sleep 3
ev "probe.loadTexts('$EXTENSION_ID')" > /dev/null
ev "probe.showAllTabs('$EXTENSION_ID')" > /dev/null
ev 'probe.clearNotifications()' > /dev/null
ev "probe.maskWifi('$SAMPLE_WIFI')" > /dev/null
ev 'probe.away()' > /dev/null
sleep 8

gjs -m "$DIR/record.js" "$TMP/demo" 16 240 0 960 700 &
RECORDER=$!
sleep 2
ask 'npm test && git push' > /dev/null &
sleep 3
press pill.allowOnce
sleep 2.2
ev "probe.hover('frodo-pill')" > /dev/null
sleep 0.6
tab claude
sleep 1.5
tab github
sleep 1.5
ev 'probe.away()' > /dev/null
press app.collapse
wait "$RECORDER"

sleep 2
shot pill-idle frodo-pill 14
notify-send -a Thunderbird -i mail-unread "$SAMPLE_MAIL" "$SAMPLE_MAIL_BODY"
sleep 1.2
shot pill-notification frodo-pill 14
sleep 5
working 'npm run build'
sleep 1.2
shot pill-claude frodo-pill 14
sleep 5
ask 'git push' &
sleep 1.5
shot pill-permission frodo-pill 14
pkill -f "$ROOT/dist/hooks/claude-session.sh"
hook '{"session_id":"frodo","cwd":"/home/demo/frodo","hook_event_name":"PostToolUse","tool_name":"Bash"}'
sleep 6

ev "probe.hover('frodo-pill')" > /dev/null
sleep 1.5
tab github
press github.refreshNow
ev 'probe.away()' > /dev/null
press app.collapse
sleep 3
shot pill-github frodo-pill 14
sleep 6

ev "probe.hover('frodo-pill')" > /dev/null
sleep 1.5
tab general
shot general frodo-panel 24
tab claude
gdbus call --session --dest org.gnome.Shell --object-path /org/gnome/Shell/Screenshot --method org.gnome.Shell.Screenshot.ScreenshotArea \
    80 32 1280 640 false "$OUT/social.png" > /dev/null
for name in calendar workspaces claude:ai notifications performance github; do
    tab "${name%:*}"
    [ "$name" = performance ] && sleep 3
    shot "${name#*:}" frodo-panel 24
done
ev "probe.press('$SAMPLE_PR_42')" > /dev/null
sleep 1
shot github-conflict frodo-panel 0
press app.islandSettings
sleep 1.5
shot settings frodo-panel 24
press app.islandSettings
sleep 1.5
press github.settings
sleep 1.5
shot settings-github frodo-panel 0

kill "$AGENT" "$PLAYER" 2> /dev/null
pkill -f "$ROOT/dist/hooks/claude-session.sh" 2> /dev/null
kill "$SHELL_PID"
wait "$SHELL_PID" 2> /dev/null || true
INNER
headless_run "$TMP/inner.sh" DIR="$DIR" ROOT="$ROOT" OUT="$OUT" CLAUDE_CONFIG_DIR="$TMP/.claude" FAKE_API="http://127.0.0.1:$FAKE_PORT" \
    FAKE_MEMINFO="$TMP/meminfo" \
    FRODO_GITHUB_GRAPHQL_URL="http://127.0.0.1:$FAKE_PORT/graphql" > /dev/null 2>&1
kill "$FAKE_SERVER" 2> /dev/null || true
gst-launch-1.0 -q filesrc location="$TMP/demo.mp4" ! decodebin ! videoconvert ! videorate ! video/x-raw,framerate=15/1 ! pngenc ! \
    multifilesink location="$TMP/frames/%04d.png"
python3 "$DIR/gif.py" "$TMP/frames" "$OUT/demo.gif" 960
ls "$OUT"
echo "log: $TMP/shell.log"
headless_errors
