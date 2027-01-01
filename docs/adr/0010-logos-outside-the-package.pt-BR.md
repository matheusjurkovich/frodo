# No Linux, as logos de terceiros ficam fora do pacote da extensão

[English](0010-logos-outside-the-package.md)

O extensions.gnome.org recusa pacote com marca registrada sem permissão do dono. O zip da extensão leva só ícones genéricos, e as logos do Claude, do Codex, do Google e do Spotify vão num `frodo-logos.zip` da release do GitHub, extraído em `~/.local/share/frodo/icons/`. O `frodoIcon` usa o arquivo dessa pasta quando existe e, sem ele, o genérico de `GENERIC_ICONS`.

## Opções consideradas

- **Dois zips da extensão, um com logos:** os dois teriam o mesmo uuid, e uma atualização vinda do extensions.gnome.org trocaria o que tem logos pelo genérico.
- **Botão na extensão para baixar as logos:** poria de volta, pela interface, o que a regra tira do pacote.

## Consequências

- A pasta aceita qualquer `frodo-<nome>-symbolic.svg`, não só as logos.
- Quem instala pelo `get.sh` ou pelo `install.sh` recebe as logos sem fazer nada; quem instala pelo extensions.gnome.org vê os genéricos.
- O macOS não muda: o app continua com as logos de `shared/icons/`.
