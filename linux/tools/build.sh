#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
rm -rf dist .build/logos
tsc -p tsconfig.build.json
find dist -name '*.types.js' -delete
prettier --ignore-path /dev/null --log-level warn --write 'dist/**/*.js'
cp metadata.json stylesheet.css CREDITS.md ../LICENSE dist/
cp -r schemas dist/
mkdir -p dist/hooks dist/icons .build/logos
cp ../shared/hooks/claude-session.sh dist/hooks/
chmod +x dist/hooks/claude-session.sh
cp ../shared/icons/*.svg ../shared/icons/LICENSE-phosphor dist/icons/
for logo in claude codex google spotify; do
    mv "dist/icons/frodo-$logo-symbolic.svg" .build/logos/
done
cp ../shared/icons/README.md ../shared/icons/LICENSE-lobe-icons .build/logos/
glib-compile-schemas dist/schemas
