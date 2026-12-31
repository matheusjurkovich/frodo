#!/bin/sh
set -eu
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
HEADLESS_LIB="$ROOT/tools/headless.sh"
. "$HEADLESS_LIB"
headless_prepare "$ROOT"
cp -r "$ROOT/tools/screenshots/probe" "$TMP/data/gnome-shell/extensions/probe@frodo"
LANGUAGES="$(sed -n '/<key name="language"/,/<\/key>/s/.*<choice value="\(.*\)".*/\1/p' "$ROOT/schemas/org.gnome.shell.extensions.frodo.gschema.xml" | tr '\n' ' ')"
cat > "$TMP/inner.sh" << 'INNER'
. "$HEADLESS_LIB"
headless_start_shell --headless --virtual-monitor 1440x900
gnome-extensions enable probe@frodo
gnome-extensions enable "$EXTENSION_ID"
headless_wait_active
sleep 2
ev() {
    gdbus call --session --dest org.gnome.Shell --object-path /org/gnome/Shell --method org.gnome.Shell.Eval "$1"
    sleep "$2"
}
{
    ev "probe.speak('$EXTENSION_ID', 'es')" 1
    ev "probe.hover('frodo-pill')" 1
    ev "probe.openTab('general')" 0.5
    ev "probe.openTab('calendar')" 0.5
    ev 'probe.keepsEventName()' 0 >> "$TMP/open.txt"
    ev "probe.press('Configuración de la isla')" 0.5
    ev "probe.speak('$EXTENSION_ID', 'en')" 1
    ev "probe.shows('frodo-settings-nav')" 0 >> "$TMP/open.txt"
    ev 'probe.away()' 0.5
} > "$TMP/steps.txt"
for language in $LANGUAGES auto; do ev "probe.speak('$EXTENSION_ID', '$language')" 1 >> "$TMP/languages.txt"; done
gnome-extensions disable "$EXTENSION_ID"
sleep 1
gnome-extensions enable "$EXTENSION_ID"
headless_wait_active
sleep 1
LC_ALL=C gnome-extensions info "$EXTENSION_ID" > "$TMP/info.txt" 2>&1
kill "$SHELL_PID"
wait "$SHELL_PID" 2> /dev/null || true
INNER
headless_run "$TMP/inner.sh" LANGUAGES="$LANGUAGES" FAKE_API=http://127.0.0.1:9 FAKE_MEMINFO=/proc/meminfo > /dev/null 2>&1
STATE="$(sed -n 's/^ *State: //p' "$TMP/info.txt")"
ERRORS="$(headless_errors | wc -l)"
SPOKEN="$(grep -c '^(true' "$TMP/languages.txt" || true)"
OPEN="$(grep -c "^(true, 'true')" "$TMP/open.txt" || true)"
EXPECTED="$(echo "$LANGUAGES auto" | wc -w)"
echo "state: $STATE"
echo "frodo errors: $ERRORS"
echo "languages: $SPOKEN of $EXPECTED"
echo "open island checks: $OPEN of 2"
if [ "$STATE" = "ACTIVE" ] && [ "$ERRORS" = "0" ] && [ "$SPOKEN" = "$EXPECTED" ] && [ "$OPEN" = "2" ]; then
    rm -rf "$TMP"
else
    echo "log: $TMP/shell.log"
    exit 1
fi
