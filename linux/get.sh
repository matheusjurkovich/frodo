#!/bin/sh
set -eu
UUID=frodo@matheusjurkovich.github.io
RELEASES="${FRODO_RELEASES_URL:-https://api.github.com/repos/matheusjurkovich/frodo/releases}"
DEST="${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell/extensions/$UUID"

fail() {
    printf 'frodo: %s\n' "$1" >&2
    exit 1
}

[ -L "$DEST" ] && fail "development install at $DEST; update it with install.sh or delete the link"

JSON="$(curl -fsSL "$RELEASES")" || fail "could not read the releases from $RELEASES"
URL="$(printf '%s' "$JSON" | grep -o '"browser_download_url": *"[^"]*/linux-v[^/"]*/frodo-linux-[^/"]*\.zip"' | sed 's/.*"\([^"]*\)"$/\1/' | sort -V | tail -n 1)"
[ -n "$URL" ] || fail "no linux release found"
ZIP_NAME="${URL##*/}"
VERSION="${ZIP_NAME#frodo-linux-}"
VERSION="${VERSION%.zip}"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
curl -fsSL -o "$TMP/$ZIP_NAME" "$URL" || fail "could not download $URL"
gnome-extensions install --force "$TMP/$ZIP_NAME"
[ -f "$DEST/schemas/gschemas.compiled" ] || glib-compile-schemas "$DEST/schemas"
LOGOS="${XDG_DATA_HOME:-$HOME/.local/share}/frodo/icons"
if ! { curl -fsSL -o "$TMP/frodo-logos.zip" "${URL%/*}/frodo-logos.zip" 2> /dev/null && mkdir -p "$LOGOS" && unzip -qo "$TMP/frodo-logos.zip" -d "$LOGOS"; }; then
    printf 'frodo: could not install the logo pack; the icons stay generic\n' >&2
fi
gnome-extensions enable "$UUID" 2> /dev/null || true
printf 'Frodo %s installed. Log out and back in to load it.\n' "$VERSION"
