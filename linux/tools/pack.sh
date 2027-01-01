#!/bin/sh
set -eu
VERSION="${1:?usage: pack.sh <version>}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ZIP="$ROOT/frodo-linux-$VERSION.zip"
LOGOS="$ROOT/frodo-logos.zip"
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT
cp -a "$ROOT/dist/." "$STAGE/"
rm -f "$STAGE/schemas/gschemas.compiled"
jq --arg version "$VERSION" '. + {"version-name": $version}' "$ROOT/dist/metadata.json" > "$STAGE/metadata.json"
rm -f "$ZIP" "$LOGOS"
(cd "$STAGE" && zip -qr "$ZIP" .)
(cd "$ROOT/.build/logos" && zip -qr "$LOGOS" .)
LIST="$(zipinfo "$ZIP")"
fail() {
    echo "pack: $1" >&2
    rm -f "$ZIP" "$LOGOS"
    exit 1
}
echo "$LIST" | grep -qE 'gschemas\.compiled|\.map$|\.types\.js$|\.test\.sh$' && fail "file that does not belong in the package"
echo "$LIST" | grep -qE 'frodo-(claude|codex|google|spotify)-symbolic\.svg$' && fail "third-party logo in the package; it goes in frodo-logos.zip"
for file in extension.js LICENSE CREDITS.md schemas/org.gnome.shell.extensions.frodo.gschema.xml; do
    echo "$LIST" | grep -qF " $file" || fail "$file is missing"
done
echo "$LIST" | grep -qE '^-rwx.* hooks/claude-session\.sh$' || fail "hooks/claude-session.sh is not executable"
LONG="$(LC_ALL=C.UTF-8 grep -rnE --include='*.js' '.{201}' "$STAGE" | cut -d: -f1,2 || true)"
[ -z "$LONG" ] || fail "line with more than 200 characters: $LONG"
grep -A3 'disable() {' "$STAGE/extension.js" | grep -q '/\* unlock-dialog' || fail "the unlock-dialog comment is missing in disable()"
jq -e '.description | test("clipboard"; "i")' "$STAGE/metadata.json" > /dev/null || fail "the description does not declare the clipboard"
echo "$ZIP"
echo "$LOGOS"
