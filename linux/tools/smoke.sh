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
for language in $LANGUAGES auto; do
    gdbus call --session --dest org.gnome.Shell --object-path /org/gnome/Shell --method org.gnome.Shell.Eval \
        "probe.speak('$EXTENSION_ID', '$language')" >> "$TMP/languages.txt"
    sleep 1
done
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
EXPECTED="$(echo "$LANGUAGES auto" | wc -w)"
echo "state: $STATE"
echo "frodo errors: $ERRORS"
echo "languages: $SPOKEN of $EXPECTED"
if [ "$STATE" = "ACTIVE" ] && [ "$ERRORS" = "0" ] && [ "$SPOKEN" = "$EXPECTED" ]; then
    rm -rf "$TMP"
else
    echo "log: $TMP/shell.log"
    exit 1
fi
