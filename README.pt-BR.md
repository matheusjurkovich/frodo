# Frodo

[English](README.md)

Uma dynamic island para o seu desktop. Aprove o que o Claude Code pede, acompanhe suas cotas de IA e controle o sistema sem trocar de janela.

<p align="center"><img src="linux/docs/pt-BR/demo.gif" alt="O Claude pede para rodar um comando, a pílula mostra Negar e Permitir uma vez e confirma; depois a ilha abre nas abas IA e GitHub" width="800"></p>

Fechada, é uma pílula com hora, bateria, memória e cotas de IA. Quando algo precisa de você, ela muda e mostra o botão que resolve. Aberta, vira uma ilha com abas.

## Por que usar

- **Leve.** No Linux, roda dentro do próprio GNOME Shell, sem Electron, sem WebView e sem processo extra. A exceção é o player do Spotify, que é opcional. No macOS, é um app nativo em Swift.
- **Só o que importa.** Pedido de permissão com Negar e Permitir uma vez, reunião chegando com Entrar, falha com o botão que conserta e PR com conflito ou CI falhando (desligado por padrão no macOS).
- **Tudo na ilha.** Controles do sistema, abas e configurações ficam no mesmo lugar, sem outra janela.

A extensão do GNOME fala inglês, português, espanhol, japonês, alemão, francês e coreano. O app do macOS é só em português do Brasil.

## Instalar

### Linux

Precisa do GNOME Shell 50 no Wayland (`gnome-shell --version` mostra a sua versão).

```bash
curl -fsSL https://raw.githubusercontent.com/matheusjurkovich/frodo/master/linux/get.sh | sh
```

Saia e entre na sessão para carregar. Rodar o comando de novo atualiza. Outras formas de instalar estão no [guia do Linux](linux/README.pt-BR.md#instalação).

### macOS

Precisa do macOS 14 ou mais novo. Baixe o [`Frodo-1.4.0.dmg`](https://github.com/matheusjurkovich/frodo/releases/download/macos-v1.4.0/Frodo-1.4.0.dmg) e arraste para Aplicativos.

O app ainda não é notarizado, então o macOS bloqueia a primeira abertura. No macOS 14, clique nele com o botão direito e escolha Abrir. Do 15 em diante, tente abrir e depois libere em Ajustes do Sistema › Privacidade e Segurança.

### Ligar os assistentes

As sessões e os pedidos de permissão chegam por um hook. Abra Configurações › IA e clique em **Instalar hook** no assistente que você usa. Depois, reinicie o assistente. No macOS, o botão do Claude Code copia um bloco, e você cola no `~/.claude/settings.json`.

Passo a passo: [Linux](linux/README.pt-BR.md#sessões-do-claude-code) e [macOS](macos/README.pt-BR.md#sessões-de-ia).

## Conheça

<table>
  <tr>
    <td width="50%" valign="top"><img src="linux/docs/pt-BR/ai.png" alt="Aba IA com as sessões abertas e as cotas do Claude, do Codex e do Gemini"><br><b>IA</b><br>Sessões e cotas do Claude Code, do Codex e do Gemini CLI juntas.</td>
    <td width="50%" valign="top"><img src="linux/docs/pt-BR/github.png" alt="Aba GitHub com a lista de pull requests e o que falta em cada um"><br><b>GitHub</b> (Linux)<br>Seus PRs com conflito, alteração pedida ou CI falhando, com aviso na pílula.</td>
  </tr>
  <tr>
    <td valign="top"><img src="linux/docs/pt-BR/general.png" alt="Aba Geral com controles do sistema, som, player e atalhos"><br><b>Geral</b><br>Controles do sistema, som, player e atalhos.</td>
    <td valign="top"><img src="linux/docs/pt-BR/calendar.png" alt="Aba Calendário com o mês e os eventos do dia"><br><b>Calendário</b><br>O mês e os eventos do dia. A pílula avisa quando a reunião está chegando.</td>
  </tr>
</table>

As imagens são da versão Linux, com dados de exemplo. As outras abas estão no [guia do Linux](linux/README.pt-BR.md#abas) e no [guia do macOS](macos/README.pt-BR.md#abas).

## Linux e macOS

|              | Linux                                                                               | macOS                                                                     |
| ------------ | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Requisito    | GNOME Shell 50, Wayland                                                             | macOS 14 ou mais novo, Apple Silicon ou Intel                             |
| Feito em     | TypeScript, dentro do GNOME Shell                                                   | Swift (SwiftUI + AppKit)                                                  |
| Idioma       | Sete, à escolha nas configurações                                                   | Português do Brasil                                                       |
| Abas comuns  | Geral, Calendário, IA, Notificações, Desempenho e o mixer (Volume por app no Linux) | As mesmas                                                                 |
| Só no Linux  | GitHub, Spotify e Áreas de trabalho                                                 |                                                                           |
| Notificações | De todos os apps                                                                    | Só as do Claude Code e os avisos do Frodo                                 |
| Mixer        | Volume por app                                                                      | Lista os apps, sem volume por app                                         |
| Guia         | [`linux/README.pt-BR.md`](linux/README.pt-BR.md)                                    | [`macos/README.pt-BR.md`](macos/README.pt-BR.md)                          |
| Download     | [Releases](https://github.com/matheusjurkovich/frodo/releases) `linux-v*`           | [Releases](https://github.com/matheusjurkovich/frodo/releases) `macos-v*` |

O resto das diferenças está em [O que o macOS não deixa fazer](macos/README.pt-BR.md#o-que-o-macos-não-deixa-fazer).

## Contribuindo

- **Onde fica cada coisa:** `linux/` é a extensão, `macos/` é o app, `site/` é a [página do Frodo](https://matheusjurkovich.github.io/frodo/pt/), `shared/` tem o hook e os ícones, e `docs/` guarda specs, planos e decisões de arquitetura.
- **Como rodar:** [`linux/CONTRIBUTING.pt-BR.md`](linux/CONTRIBUTING.pt-BR.md) e [Desenvolvimento no macOS](macos/README.pt-BR.md#desenvolvimento). Regras de código em [`linux/CLAUDE.md`](linux/CLAUDE.md) e [`macos/CLAUDE.md`](macos/CLAUDE.md), só em inglês.
- **Commits:** Conventional Commits em inglês, minúsculos (`feat: ...`, `fix: ...`), verificados pelo commitlint. Rode `npm ci` em `linux/` uma vez para instalar o hook do git.
- **Mudança grande:** começa por spec e plano em `docs/superpowers/`.
- **Releases:** cada plataforma tem versão e tag próprias. `linux-vX.Y.Z` gera o `frodo-linux-X.Y.Z.zip` e o `frodo-logos.zip`, e `macos-vX.Y.Z` gera o `Frodo-X.Y.Z.dmg`.

## Licença e créditos

[GPL-2.0-or-later](LICENSE): versão 2 da GPL ou, à sua escolha, qualquer versão posterior. Os créditos da lógica da aba do Claude e dos ícones estão no [guia do Linux](linux/README.pt-BR.md#licença-e-créditos).
