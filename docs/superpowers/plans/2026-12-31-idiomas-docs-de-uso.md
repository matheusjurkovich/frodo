# Docs de uso em inglês e português: plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Quem lê só inglês instala e usa o Frodo pelos três READMEs; quem lê português encontra a mesma coisa ao lado.

**Architecture:** O README atual de cada pasta vira `README.pt-BR.md`, e o `README.md` é reescrito em inglês. O roteiro das imagens passa a rodar
uma vez por idioma, com o shell inteiro no idioma da imagem, e aperta os botões pelo catálogo da própria extensão.

**Tech Stack:** Markdown, shell, GJS (`probe`), Python (servidor falso e GIF).

**Spec:** `docs/superpowers/specs/2026-12-31-idiomas-design.md`, seção "Docs de uso (PR 3)"

## Global Constraints

- Docs em inglês e português, com o inglês como principal. Link entre docs leva à versão do mesmo idioma.
- Rótulo da interface citado como está em `linux/src/shared/i18n/en.ts` e `pt.ts`. No macOS, o rótulo em português, com a tradução entre
  parênteses na versão em inglês.
- Sem comentário em arquivo nenhum. Imagem só sai de `npm run screenshots`.
- Nenhuma mudança em `linux/src/` nem em `macos/Sources/`.
- `linux/CONTRIBUTING.md` e os `CLAUDE.md` só mudam onde citam o que este PR muda; traduzi-los é o PR 4.

## Review Focus

- Âncora de seção que mudou de idioma: todo link relativo dos seis READMEs aponta para arquivo e título que existem.
- Comando `curl` ou `.dmg` diferente entre os dois READMEs da raiz: o teste do site confere os dois.
- Imagem em português com um texto em inglês, ou o contrário: conferência uma a uma, inclusive os controles do GNOME.
- App, processo, rede ou nome de gente da máquina nas abas Geral e Desempenho: conferência antes do commit.
- Leitor de inglês no macOS: o aviso de que a interface é em português vem antes de qualquer instrução.

---

### Task 1: Instaladores e notas de release em inglês

**Files:** Modify `linux/tools/get.test.sh`, `linux/get.sh`, `linux/install.sh`, `.github/workflows/release-macos.yml`

- [ ] **Step 1:** Em `get.test.sh`, trocar o texto esperado: `Frodo 1.2.0 installed`, `Frodo 1.10.0 installed`, `icons stay generic`,
  `no linux release found`, `could not read the releases`.
- [ ] **Step 2:** `sh linux/tools/get.test.sh`. Esperado: só essas cinco checagens em `FAIL`.
- [ ] **Step 3:** Traduzir as mensagens de `get.sh` e `install.sh`. Mesmo comando: tudo `ok`.
- [ ] **Step 4:** Traduzir `notes` no `release-macos.yml`. A frase da primeira abertura passa a valer também do macOS 15 em diante, como no README.
- [ ] **Step 5:** Commit.

### Task 2: Imagens nos dois idiomas

**Files:** Create `linux/tools/screenshots/samples/en.sh` e `pt.sh`; modify `run.sh`, `probe/extension.js`, `fake-api.py`, `mpris.js` em
`linux/tools/screenshots/`; rename `linux/docs/*.png`; create `linux/docs/pt-BR/`

**Interfaces:**
- `run.sh` sem argumento gera `en` e `pt`; `run.sh en` ou `run.sh pt` gera um. `en` grava em `docs/`, `pt` em `docs/pt-BR/`.
- `samples/<idioma>.sh`: idioma do shell (`LC_ALL`, `LANGUAGE`), pasta das imagens (`IMAGES`) e textos de exemplo (`SAMPLE_*`), com os mesmos
  nomes nos dois. O `run.sh` exporta tudo e o `fake-api.py` lê do ambiente; `mpris.js <capa> <título> <artista> <álbum>`.
- `probe.loadTexts(id)` importa o catálogo da extensão, e `probe.t` devolve o do idioma em uso: `probe.press(probe.t.pill.allowOnce)`.
- Nomes: `ai`, `calendar`, `demo.gif`, `general`, `github`, `github-conflict`, `notifications`, `performance`, `pill-claude`, `pill-github`,
  `pill-idle`, `pill-notification`, `pill-permission`, `settings`, `settings-github`, `social`, `workspaces`.

- [ ] **Step 1:** `git mv` das imagens atuais para os nomes novos em `docs/pt-BR/`, para o histórico acompanhar.
- [ ] **Step 2:** Mudar o roteiro. O shell sobe com `LC_ALL` do idioma (`C.UTF-8` para o inglês, que é o texto original do GNOME).
- [ ] **Step 3:** `npm run screenshots`. Esperado: 17 arquivos em cada pasta e nenhuma linha de erro do Frodo depois de `log:`.
- [ ] **Step 4:** Olhar as 34 imagens uma a uma, e o GIF por uma folha de quadros.
- [ ] **Step 5:** Acertar `linux/CONTRIBUTING.md` (seção Imagens) e `linux/CLAUDE.md`. Commit.

### Task 3: READMEs

**Files:** Rename `README.md`, `linux/README.md`, `macos/README.md` → `README.pt-BR.md` ao lado; create os três `README.md` em inglês; modify
`site/tests/content.test.js`, `.github/workflows/site.yml`, `CLAUDE.md`, `linux/CLAUDE.md`, `macos/CLAUDE.md`, `linux/CONTRIBUTING.md`

- [ ] **Step 1:** `content.test.js` confere o `curl` e o `.dmg` nos dois READMEs da raiz. `npm test` em `site/`: falha porque falta o
  `README.pt-BR.md`.
- [ ] **Step 2:** Mover os três e acertar links, imagens e a linha do outro idioma no topo. O parágrafo "English:" sai.
- [ ] **Step 3:** Escrever os três em inglês, com as mesmas seções, tabelas, blocos e imagens.
- [ ] **Step 4:** `npm test` em `site/`: verde. Script descartável confere cada link relativo, âncora e imagem dos seis arquivos e compara a
  quantidade de títulos, blocos e imagens de cada par.
- [ ] **Step 5:** Commit.

### Task 4: Fechamento

- [ ] **Step 1:** `npm run check` em `linux/`, `sh linux/tools/get.test.sh`, `npm run smoke`, `npm test` e `npm run build` em `site/`.
- [ ] **Step 2:** Revisão do diff por alguém que não escreveu: tradução fiel, rótulos iguais ao catálogo, instruções que funcionam.
- [ ] **Step 3:** PR em inglês com `--assignee @me`. Sem merge.
