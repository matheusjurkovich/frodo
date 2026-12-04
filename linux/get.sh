#!/bin/sh
set -eu
UUID=frodo@matheusjurkovich.github.io
RELEASES="${FRODO_RELEASES_URL:-https://api.github.com/repos/matheusjurkovich/frodo/releases}"
DEST="${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell/extensions/$UUID"

SPOTIFYD_VERSION=v0.4.2
SPOTIFYD_URL="${FRODO_SPOTIFYD_URL:-https://github.com/Spotifyd/spotifyd/releases/download/$SPOTIFYD_VERSION}"
SPOTIFYD_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/frodo/bin"

fail() {
    printf 'frodo: %s\n' "$1" >&2
    exit 1
}

warn() {
    printf 'frodo: %s\n' "$1" >&2
}

spotifyd_sha512() {
    case "$1" in
        x86_64) echo a5872771a22c0dc4f7cb409cc1e47b09262a4d9939e4e8829592846d2dc93b722254b1e154efecf28a9c2309df5701b6ae6aa7c4862b8a89b34bf851268057b7 ;;
        aarch64) echo f93451e7e6537e4fad76c4cfb6e28f20da39c0c3614ee523cc8d6c98b4a913649598aed66bb2a032ab48b90a38970a2c0206eaec656721b131d3b28c4ac5112c ;;
    esac
}

install_spotifyd() {
    [ "${FRODO_NO_SPOTIFYD:-}" = 1 ] && return 0
    command -v spotifyd > /dev/null 2>&1 && return 0
    [ -x "$SPOTIFYD_DIR/spotifyd" ] && [ "$(cat "$SPOTIFYD_DIR/spotifyd.version" 2> /dev/null)" = "$SPOTIFYD_VERSION" ] && return 0
    ARCH="$(uname -m)"
    case "$ARCH" in
        amd64) ARCH=x86_64 ;;
        arm64) ARCH=aarch64 ;;
    esac
    SUM="$(spotifyd_sha512 "$ARCH")"
    [ -n "$SUM" ] && SUM="${FRODO_SPOTIFYD_SHA512:-$SUM}"
    if [ -z "$SUM" ]; then
        warn "sem player do frodo para $ARCH; a aba Spotify usa o app oficial"
        return 0
    fi
    WORK="$(mktemp -d)"
    if ! curl -fsSL -o "$WORK/spotifyd.tar.gz" "$SPOTIFYD_URL/spotifyd-linux-$ARCH-full.tar.gz"; then
        warn "não consegui baixar o spotifyd; instale pelas configurações do Spotify depois"
        rm -rf "$WORK"
        return 0
    fi
    if [ "$(sha512sum "$WORK/spotifyd.tar.gz" | cut -d ' ' -f 1)" != "$SUM" ]; then
        warn "o download do spotifyd não bateu com a assinatura da release; não instalei"
        rm -rf "$WORK"
        return 0
    fi
    if ! tar -xzf "$WORK/spotifyd.tar.gz" -C "$WORK" spotifyd; then
        warn "não consegui extrair o spotifyd"
        rm -rf "$WORK"
        return 0
    fi
    mkdir -p "$SPOTIFYD_DIR"
    install -m 755 "$WORK/spotifyd" "$SPOTIFYD_DIR/spotifyd"
    printf '%s\n' "$SPOTIFYD_VERSION" > "$SPOTIFYD_DIR/spotifyd.version"
    rm -rf "$WORK"
    printf 'Player do frodo (spotifyd %s) instalado em %s.\n' "$SPOTIFYD_VERSION" "$SPOTIFYD_DIR"
}

if [ "${FRODO_ONLY_SPOTIFYD:-}" = 1 ]; then
    install_spotifyd
    exit 0
fi

[ -L "$DEST" ] && fail "instalação de desenvolvimento em $DEST; atualize com o install.sh ou apague o link"

JSON="$(curl -fsSL "$RELEASES")" || fail "não consegui ler as releases em $RELEASES"
URL="$(printf '%s' "$JSON" | grep -o '"browser_download_url": *"[^"]*/linux-v[^/"]*/frodo-linux-[^/"]*\.zip"' | head -n 1 | sed 's/.*"\([^"]*\)"$/\1/')"
[ -n "$URL" ] || fail "nenhuma release linux encontrada"
ZIP_NAME="${URL##*/}"
VERSION="${ZIP_NAME#frodo-linux-}"
VERSION="${VERSION%.zip}"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
curl -fsSL -o "$TMP/$ZIP_NAME" "$URL" || fail "não consegui baixar $URL"
gnome-extensions install --force "$TMP/$ZIP_NAME"
[ -f "$DEST/schemas/gschemas.compiled" ] || glib-compile-schemas "$DEST/schemas"
gnome-extensions enable "$UUID" 2> /dev/null || true
install_spotifyd
printf 'Frodo %s instalado. Saia e entre na sessão para carregar.\n' "$VERSION"
