# Docs de contribuição em inglês e português: plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Quem lê só inglês entende o domínio, o design, as decisões e as regras do código e contribui; quem lê português encontra a mesma doc ao
lado, e um teste avisa quando as duas se separam.

**Architecture:** A doc atual vira `<nome>.pt-BR.md` por `git mv`, e o `<nome>.md` é reescrito em inglês com as mesmas seções. Um script de Node em
`linux/tools/`, no molde do `glass.test.js`, compara cada par dentro do `npm run check`.

**Tech Stack:** Markdown, Node (só biblioteca padrão), shell, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-31-idiomas-design.md`, seção "Docs de contribuição (PR 4)"

## Global Constraints

- Inglês como principal. A linha no topo leva ao outro idioma, e link entre docs leva à versão do mesmo idioma.
- Termos da tabela "Tom e termos" da spec; rótulo da interface como está em `linux/src/shared/i18n/en.ts` e `pt.ts`.
- Nenhum comentário em arquivo nenhum. Nenhuma mudança em `linux/src/` nem em `macos/Sources/`.
- `design-tokens.test.sh` lê só o `DESIGN.md` e recusa o mesmo que recusa hoje; só as mensagens mudam de idioma.
- O Prettier de `linux/` só roda em `linux/`. Specs, planos, changelog e nomes de teste antigos ficam como estão.

## Decisões deste plano

- Os tokens ficam num lugar só: o `DESIGN.pt-BR.md` não repete o cabeçalho YAML e aponta para o do `DESIGN.md`.
- Título de seção que hoje está em inglês na doc em português ("Consequences", "Overview") vai para português no `.pt-BR.md`.
- No glossário em inglês, a entrada é **termo em inglês** (`nome no código`, _termo em português_).
- "Outros scripts" cobre tudo que um contribuidor lê ao rodar o projeto: `linux/tools/`, `linux/tests/` (erros do runner e das fixtures),
  `shared/hooks/claude-session.test.sh`, `site/build.mjs` e os nomes dos passos em `.github/workflows/`.

## Review Focus

- Doc nova só em um idioma: o teste falha com o nome do arquivo que falta, inclusive ADR novo.
- `#` dentro de bloco de código (comentário de shell) não conta como título.
- Link ou âncora que mudou de idioma ou de nome: script descartável confere cada um, inclusive nos READMEs.
- Número, chave, caminho ou cor perdidos na tradução: script descartável compara os trechos de código e os hex de cada par.
- Regra do `CLAUDE.md` que some ou muda de sentido ao traduzir: releitura par a par antes do commit.

---

### Task 1: Teste dos pares

**Files:** Create `linux/tools/doc-pairs.test.js`; modify `linux/package.json` (`test:sh`), `.github/workflows/ci-linux.yml`

**Interfaces:** `node tools/doc-pairs.test.js [raiz]`. Cobre `README.md`, `linux/README.md`, `macos/README.md`, `linux/CONTRIBUTING.md`,
`GLOSSARY.md`, `DESIGN.md`, `PRODUCT.md` e todo arquivo de `docs/adr/`. Sai com 1 e uma linha por diferença: `<doc>: missing <par>` ou
`<doc>: 9 headings, <par>: 8`. Sem diferença, `doc-pairs: ok`.

- [ ] **Step 1:** Escrever o teste e rodar. Esperado: falha com os quatro arquivos e os dez ADRs sem par; os três READMEs passam.
- [ ] **Step 2:** Depois da Task 2, rodar de novo: `doc-pairs: ok`. Tirar de uma cópia um título, um bloco de código e uma imagem, um por vez,
  e ver cada um falhar.
- [ ] **Step 3:** `ci-linux.yml` passa a rodar com `*.md`, `docs/adr/**` e `macos/README*.md`, no lugar de `DESIGN.md`.

### Task 2: Docs nos dois idiomas

**Files:** `linux/CONTRIBUTING.md`, `GLOSSARY.md`, `DESIGN.md`, `PRODUCT.md`, `docs/adr/*.md`, cada um com o `.pt-BR.md` ao lado; create
`docs/adr/0011-own-translation-catalog.md` e o par; modify os READMEs onde apontam para essas docs

Nomes dos ADRs: `0001-monorepo-with-independent-platforms`, `0002-no-resident-process-on-linux`, `0003-domain-layers-enforced-by-lint`,
`0004-borrowed-native-controls`, `0005-single-hook-with-file-based-permission`, `0006-quotas-from-unofficial-sources`,
`0007-verified-design-tokens`, `0008-spotify-through-soloist`, `0009-macos-island-in-a-fixed-panel`, `0010-logos-outside-the-package`.

- [ ] **Step 1:** `git mv` para os nomes novos, com a linha do outro idioma e os links do mesmo idioma.
- [ ] **Step 2:** Escrever as versões em inglês.
- [ ] **Step 3:** ADR 0011, com os três caminhos da spec. Commit.

### Task 3: Docs só em inglês

**Files:** `CLAUDE.md`, `linux/CLAUDE.md`, `macos/CLAUDE.md`, `shared/icons/README.md`

- [ ] **Step 1:** Traduzir, com a regra nova: quem muda uma doc muda as duas versões no mesmo commit, e o teste que confere.
- [ ] **Step 2:** Tirar dos READMEs os avisos "(in Portuguese for now)". Commit.

### Task 4: Mensagens em inglês

**Files:** `linux/eslint.config.js`, `linux/tools/*.sh`, `linux/tools/*.test.js`, `linux/tests/entry.js`, `linux/tests/fixtures.ts`,
`shared/hooks/claude-session.test.sh`, `site/build.mjs`, `.github/workflows/*.yml`

- [ ] **Step 1:** Trocar só o texto. Teste que compara mensagem muda junto.
- [ ] **Step 2:** Provocar uma falha do ESLint, uma do `pack.sh` e uma de cada teste de ferramenta e ler a mensagem. Commit.

### Task 5: Fechamento

- [ ] **Step 1:** `npm run check` e `npm run pack -- 0.0.0-ci` em `linux/`, `npm test` e `npm run build` em `site/`.
- [ ] **Step 2:** Revisão do diff por alguém que não escreveu: tradução fiel, termos iguais aos do glossário, nada perdido.
- [ ] **Step 3:** PR em inglês com `--assignee @me`. Sem merge.
