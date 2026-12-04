#!/bin/sh
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
GET="$HERE/../get.sh"
TMP="$(mktemp -d)"
FAILURES=0
trap 'rm -rf "$TMP"' EXIT

check() {
    if [ "$2" = "$3" ]; then
        printf 'ok   %s\n' "$1"
    else
        printf 'FAIL %s\n  esperado: %s\n  obtido:   %s\n' "$1" "$2" "$3"
        FAILURES=$((FAILURES + 1))
    fi
}

mkdir -p "$TMP/bin" "$TMP/rel/linux-v1.2.0" "$TMP/rel/linux-v1.1.0" "$TMP/rel/macos-v0.3.0"
for version in 1.2.0 1.1.0; do
    (cd "$TMP/rel" && printf '{}' > metadata.json && zip -q "linux-v$version/frodo-linux-$version.zip" metadata.json)
done
cat > "$TMP/bin/gnome-extensions" << 'STUB'
#!/bin/sh
printf 'gnome-extensions %s\n' "$*" >> "$CALLS"
[ "$1" = install ] && mkdir -p "$XDG_DATA_HOME/gnome-shell/extensions/frodo@matheusjurkovich.github.io/schemas"
exit 0
STUB
cat > "$TMP/bin/glib-compile-schemas" << 'STUB'
#!/bin/sh
printf 'glib-compile-schemas %s\n' "$*" >> "$CALLS"
STUB
cat > "$TMP/bin/uname" << 'STUB'
#!/bin/sh
printf '%s\n' "${FAKE_ARCH:-x86_64}"
STUB
chmod +x "$TMP/bin/gnome-extensions" "$TMP/bin/glib-compile-schemas" "$TMP/bin/uname"

mkdir -p "$TMP/spotifyd/pack"
printf '#!/bin/sh\nexit 0\n' > "$TMP/spotifyd/pack/spotifyd"
(cd "$TMP/spotifyd/pack" && tar -czf "$TMP/spotifyd/spotifyd-linux-x86_64-full.tar.gz" spotifyd)
SPOTIFYD_SUM="$(sha512sum "$TMP/spotifyd/spotifyd-linux-x86_64-full.tar.gz" | cut -d ' ' -f 1)"

release() {
    printf '{"tag_name":"%s","assets":[{"name":"%s","browser_download_url": "file://%s/rel/%s/%s"}]}' "$1" "$2" "$TMP" "$1" "$2"
}

run_get() {
    rm -f "$TMP/calls"
    env PATH="$TMP/bin:$PATH" HOME="$TMP/home" XDG_DATA_HOME="$TMP/data" CALLS="$TMP/calls" FRODO_RELEASES_URL="file://$TMP/releases.json" \
        FRODO_SPOTIFYD_URL="file://$TMP/spotifyd" FRODO_SPOTIFYD_SHA512="${SUM_OVERRIDE-$SPOTIFYD_SUM}" "$@" \
        sh "$GET" > "$TMP/out" 2> "$TMP/err"
}

PLAYER="$TMP/data/frodo/bin"

DEST="$TMP/data/gnome-shell/extensions/frodo@matheusjurkovich.github.io"

printf '[%s,%s,%s]' "$(release macos-v0.3.0 frodo-macos-0.3.0.zip)" "$(release linux-v1.2.0 frodo-linux-1.2.0.zip)" \
    "$(release linux-v1.1.0 frodo-linux-1.1.0.zip)" > "$TMP/releases.json"
run_get
check "instala a release linux mais nova" "0" "$?"
check "passa o zip mais novo ao gnome-extensions" "1" "$(grep -c '^gnome-extensions install --force .*/frodo-linux-1.2.0.zip$' "$TMP/calls")"
check "compila o schema que o zip não traz" "glib-compile-schemas $DEST/schemas" "$(grep '^glib-compile-schemas' "$TMP/calls")"
check "liga a extensão" "1" "$(grep -c '^gnome-extensions enable frodo@matheusjurkovich.github.io$' "$TMP/calls")"
check "avisa a versão instalada" "1" "$(grep -c 'Frodo 1.2.0 instalado' "$TMP/out")"
check "instala o player do frodo" "1" "$([ -x "$PLAYER/spotifyd" ] && echo 1 || echo 0)"
check "grava a versão do player" "v0.4.2" "$(cat "$PLAYER/spotifyd.version")"

rm -rf "$PLAYER"
SUM_OVERRIDE="$(printf '0%.0s' $(seq 128))" run_get
check "hash errado não impede a extensão" "0" "$?"
check "hash errado não instala o player" "0" "$([ -e "$PLAYER/spotifyd" ] && echo 1 || echo 0)"
check "hash errado avisa" "1" "$(grep -c 'não bateu com a assinatura' "$TMP/err")"

run_get FAKE_ARCH=armv7l
check "arquitetura sem asset segue sem player" "0" "$?"
check "arquitetura sem asset não instala" "0" "$([ -e "$PLAYER/spotifyd" ] && echo 1 || echo 0)"
check "arquitetura sem asset avisa" "1" "$(grep -c 'sem player do frodo para armv7l' "$TMP/err")"

run_get FRODO_ONLY_SPOTIFYD=1
check "só o player não mexe na extensão" "0" "$(cat "$TMP/calls" 2> /dev/null | grep -c '^gnome-extensions')"
check "só o player instala o player" "1" "$([ -x "$PLAYER/spotifyd" ] && echo 1 || echo 0)"

CONST="$HERE/../src/features/spotify/spotifyd.const.ts"
N=0
for arch in x86_64 aarch64; do
    N=$((N + 1))
    check "hash do $arch igual no get.sh e no spotifyd.const.ts" "$(grep -o '[0-9a-f]\{128\}' "$CONST" | sed -n "${N}p")" \
        "$(grep -o "$arch) echo [0-9a-f]*" "$GET" | grep -o '[0-9a-f]\{128\}')"
done
check "versão igual no get.sh e no spotifyd.const.ts" "$(grep -o "SPOTIFYD_VERSION = '[^']*'" "$CONST" | cut -d "'" -f 2)" \
    "$(grep -o '^SPOTIFYD_VERSION=.*' "$GET" | cut -d = -f 2)"

rm -rf "$DEST"
printf '[%s]' "$(release macos-v0.3.0 frodo-macos-0.3.0.zip)" > "$TMP/releases.json"
run_get
check "sem release linux sai com erro" "1" "$([ "$?" -ne 0 ] && echo 1 || echo 0)"
check "explica que não achou release linux" "1" "$(grep -c 'nenhuma release linux encontrada' "$TMP/err")"
check "sem release linux não instala" "0" "$(cat "$TMP/calls" 2> /dev/null | grep -c '^gnome-extensions install')"

mkdir -p "$(dirname "$DEST")" "$TMP/dev-dist"
ln -s "$TMP/dev-dist" "$DEST"
printf '[%s]' "$(release linux-v1.2.0 frodo-linux-1.2.0.zip)" > "$TMP/releases.json"
run_get
check "instalação de desenvolvimento sai com erro" "1" "$([ "$?" -ne 0 ] && echo 1 || echo 0)"
check "aponta para o install.sh" "1" "$(grep -c 'install.sh' "$TMP/err")"
check "não sobrescreve o link" "0" "$(cat "$TMP/calls" 2> /dev/null | grep -c '^gnome-extensions')"

rm -f "$DEST"
rm -f "$TMP/releases.json"
run_get
check "falha de rede sai com erro" "1" "$([ "$?" -ne 0 ] && echo 1 || echo 0)"
check "falha de rede diz que não leu as releases" "1" "$(grep -c 'não consegui ler as releases' "$TMP/err")"

[ "$FAILURES" -eq 0 ] || exit 1
