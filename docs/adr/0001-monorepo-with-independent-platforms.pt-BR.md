# Monorepo com plataformas independentes, Linux define o design

[English](0001-monorepo-with-independent-platforms.md)

Linux (`linux/`, extensão do GNOME Shell em TypeScript) e macOS (`macos/`, app Swift) vivem no mesmo repositório, mas cada um tem build, testes, versão e tag próprios (`linux-vX.Y.Z`, `macos-vX.Y.Z`) e nenhum importa do outro; o comum fica em `shared/` (hook e ícones). O Linux é a fonte do design e do comportamento: o macOS replica regras, tokens e animações e só diverge onde o sistema obriga, por isso os specs do `FrodoCore` são portados dos specs do Linux com os mesmos casos.

## Opções consideradas

- Tag única para as duas plataformas: um ajuste só do Mac geraria versão nova do Linux.
- Manter a extensão na raiz e acrescentar `macos/`: o repositório continuaria sendo "o repo do Linux".
- Código compartilhado entre as plataformas: as linguagens e os runtimes (GJS/St e SwiftUI/AppKit) não têm o que reaproveitar além do hook em shell.

## Consequências

Regra de domínio existe duas vezes (TypeScript e Swift) e pode divergir. A paridade é mantida por specs portados e por specs de paridade em `docs/superpowers/specs/`, não por código comum.
