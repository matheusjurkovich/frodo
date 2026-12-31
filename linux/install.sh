#!/bin/sh
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
DEST="$HOME/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io"
cd "$DIR"
npm run build
OLD="$HOME/.local/share/gnome-shell/extensions/frodo@matheusjurkovich"
[ -L "$OLD" ] && rm "$OLD"
mkdir -p "$(dirname "$DEST")"
ln -sfn "$DIR/dist" "$DEST"
LOGOS="${XDG_DATA_HOME:-$HOME/.local/share}/frodo/icons"
mkdir -p "$LOGOS"
cp .build/logos/* "$LOGOS/"
echo "Installed at $DEST -> $DIR/dist"
