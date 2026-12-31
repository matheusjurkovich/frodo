# CLAUDE.md — frodo

Guia do monorepo para o Claude Code. Cada plataforma tem o próprio guia; leia o da pasta em que vai mexer.

## Layout

| Caminho              | Papel                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------- |
| `linux/`             | Extensão do GNOME Shell 50 em TypeScript. Guia: `linux/CLAUDE.md`                     |
| `macos/`             | App macOS em Swift. Guia: `macos/CLAUDE.md`                                           |
| `shared/`            | Hook do Claude Code (`hooks/`) e ícones (`icons/`), usados pelas duas                 |
| `site/`              | Landing page em HTML, CSS e JavaScript sem dependência, publicada no GitHub Pages     |
| `docs/superpowers/`  | Specs (`specs/`) e planos (`plans/`) de mudanças grandes, com prefixo de data         |
| `.github/workflows/` | `ci-<plataforma>.yml`, `release-please.yml` (Linux), `release-macos.yml` e `site.yml` |
| `GLOSSARY.md`        | Vocabulário do domínio e ambiguidades abertas                                         |
| `docs/adr/`          | Decisões de arquitetura (ADRs)                                                        |
| `DESIGN.md`          | Design system: tokens (cor, fonte, raio, espaço) e componentes das telas              |
| `LICENSE`            | GPL-2.0-or-later                                                                      |

## Regras do monorepo

- Cada plataforma é independente: build, testes, versão e tag próprios. Nada em `linux/` ou `macos/` importa da outra; o que é comum fica em `shared/`.
- Tags de release por plataforma: `linux-vX.Y.Z` e `macos-vX.Y.Z`. No Linux, o release-please abre o PR de release a partir dos commits e o merge cria a tag, a release e o zip (`linux/CLAUDE.md`, seção Release). No macOS, a tag é manual e o `release-macos.yml` roda nela.
- Workflow de CI filtra por `paths`: só roda quando a pasta da plataforma (ou o próprio workflow) muda.
- Mudança grande começa por spec e plano em `docs/superpowers/`.
- Visual segue o `DESIGN.md`: canvas, `linux/stylesheet.css` e macOS usam só os tokens dele. Valor novo entra primeiro lá; `linux/tools/design-tokens.test.sh` (no `npm run check`) recusa cor, fonte ou raio do CSS fora dele.
- O site só apresenta: texto e telas dele acompanham o app, e requisitos e guias ficam no README. O teste do site recusa comando ou `.dmg` diferente do `README.md` e do `README.pt-BR.md`. O `site/index.html` é o modelo, com `{{area.chave}}` no lugar do texto, e o build monta uma página por idioma, que também funciona sem JavaScript. Frase da página mora em `site/i18n/<idioma>.js`; texto da pílula e da ilha vem direto de `linux/src/shared/i18n/` por `site/app-texts.js`, então idioma novo do site precisa existir antes na extensão.
- Os três READMEs (raiz, `linux/` e `macos/`) têm o inglês em `README.md` e o português em `README.pt-BR.md`. Quem muda um muda o outro no mesmo commit, e link entre docs leva à versão do mesmo idioma.
- Mudou comportamento visível ou estrutura: atualize o `README.md`, o `README.pt-BR.md` e o `CLAUDE.md` da plataforma (no Linux, estrutura e scripts ficam no `linux/CONTRIBUTING.md`), e o da raiz quando a mudança aparecer aqui.

## Domínio

- Nomes de código, testes, commits e issues usam o vocabulário do [`GLOSSARY.md`](GLOSSARY.md). Termo novo ou sentido novo entra no glossário no mesmo commit; o fim dele lista as ambiguidades ainda abertas.
- Decisões de arquitetura ficam em [`docs/adr/`](docs/adr/). Leia os ADRs da área antes de mudá-la; decisão nova que é difícil de reverter, surpreende quem chega e saiu de uma troca real vira ADR novo.

## TDD

Feature e bugfix seguem red → green → refactor, um teste por vez:

1. **Red:** teste na interface pública do módulo, visto falhando pelo motivo certo (para bug: o sintoma relatado).
2. **Green:** o mínimo de código para passar.
3. **Refactor:** limpar com tudo verde, rodando os testes a cada passo.

Pronto é: cada teste novo visto vermelho e depois verde, e `npm run check` (Linux) ou `swift test` (macOS) verde.

Refatoração sem mudança de comportamento começa por testes de caracterização na interface pública, verdes contra o código atual. Prove que cada um pega o que promete quebrando o código de propósito e vendo o teste ficar vermelho; só então mexa por dentro.

Bug achado no meio de outra mudança vira issue à parte, com a reprodução vermelha e a causa provável, fora do diff em andamento.

## Arquitetura

Regras decididas na revisão de arquitetura de dezembro de 2026; os guias das plataformas dizem onde cada uma mora.

- **Decisão separada da cola.** Quando e se algo acontece (prioridade, prazo, cobertura, espiada, hover) é regra num módulo testável sem shell e sem janela (timer espionado, relógio manual); o código de UI (St, SwiftUI, AppKit) só aplica o resultado. UI sem teste unitário é cola fina, conferida no shell headless ou no `--snapshot`.
- **Fato por tipo mora no dono.** O que varia por tipo de atividade fica numa tabela exaustiva por tipo (tipo novo sem entrada não compila); o que varia por assistente fica no próprio dado que ele entrega (o `Meter` traz `level`). Os consumidores só leem o fato pronto.
- **Seam com dois adaptadores.** Porta nova só quando há produção e teste (ou duas implementações reais) atrás dela; um adaptador só é indireção.
- **Um PR por módulo.** Refatoração entra em PRs pequenos, um módulo por vez, cada um com os testes que o cobrem antes.

## Commits

Conventional Commits em inglês, minúsculos (`fix: calendar goes back to the current month when the island closes`), verificados pelo commitlint no hook `commit-msg` do husky. O hook é instalado por `npm ci` em `linux/` e vale para o repositório inteiro.

## Comandos

Dentro de `linux/`: `npm ci`, `npm run check`, `npm test`, `npm run build`, `npm run smoke`, `npm run screenshots` (imagens do README), `./install.sh` (detalhes em `linux/CLAUDE.md`).

Dentro de `macos/`: `swift test`, `swift build`, `swift run Frodo --demo`, `sh scripts/bundle.sh` (detalhes em `macos/CLAUDE.md`).

Dentro de `site/`: `npm test` e `npm run build` (monta `site/dist/`, uma página por idioma, com os ícones de `shared/icons/`). Para ver a página, sirva `site/dist/` por HTTP (`python3 -m http.server -d dist`); aberta como arquivo, ela não carrega os módulos.

Na raiz: `sh shared/hooks/claude-session.test.sh` testa o protocolo do hook.

Instalação de quem usa o Linux: `curl -fsSL https://raw.githubusercontent.com/matheusjurkovich/frodo/master/linux/get.sh | sh` (teste: `sh linux/tools/get.test.sh`).

## Agent skills

### Issue tracker

Issues no GitHub Issues de `matheusjurkovich/frodo`, via `gh`. See `docs/agents/issue-tracker.md`.

### Triage labels

Cinco labels canônicos com nomes padrão (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` e `docs/adr/` na raiz. See `docs/agents/domain.md`.
