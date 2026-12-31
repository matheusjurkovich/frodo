# Vitrine no README: plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Quem abre o repositório entende o Frodo em segundos, vê a pílula em ação e instala.

**Architecture:** As capturas ganham cotas de exemplo pelo `probe` e por arquivos no `HOME` temporário, sem mudar a extensão. O guia do
Linux perde a parte de desenvolvimento, que vai para `linux/CONTRIBUTING.md`. O README da raiz é reescrito em cima das imagens novas.

**Tech Stack:** Markdown, shell, GJS (`probe`), Python (servidor falso e GIF).

**Spec:** `docs/superpowers/specs/2026-12-31-vitrine-readme-design.md`

## Global Constraints

- Texto em pt-BR; no README da raiz, um parágrafo em inglês no topo avisa que a interface é só em pt-BR.
- Nenhuma mudança em `linux/src/`, fora as duas correções descritas na spec.
- Sem comentário em código, shell ou Markdown.
- Sem número de RAM, de usuários ou depoimento.
- "Sem processo extra" vale para o Linux, com o player opcional do Spotify como exceção escrita.
- `linux/docs/demo.gif` com até 2 MB e uns 15 s; `linux/docs/social.png` com 1280×640.
- Imagens só saem de `npm run screenshots`.
- Commits só quando o dono pedir.

## Review Focus

- Script de capturas com token real no ambiente: a credencial usada é a de exemplo, e nenhuma chamada sai para `api.anthropic.com`.
- Link antigo para uma seção do `linux/README.md` que mudou de arquivo: nenhum link do repositório fica quebrado.
- Pessoa no macOS seguindo o passo do hook: o texto diz que ainda precisa colar o bloco do Claude Code.
- Pessoa sem GNOME 50: o requisito aparece antes do comando de instalação.
- README lido no tema claro e no celular: as imagens têm fundo próprio e a tabela de imagens tem duas colunas.

---

### Task 1: Cotas de exemplo e demo nova

**Files:**
- Modify: `linux/tools/screenshots/probe/extension.js`, `linux/tools/screenshots/run.sh`
- Rename: `linux/tools/screenshots/github.py` → `linux/tools/screenshots/fake-api.py`
- Regenerate: `linux/docs/*.png`, `linux/docs/demo.gif`; create `linux/docs/social.png`

**Interfaces:**
- Produces: `docs/demo.gif`, `docs/social.png`, `docs/ia.png`, `docs/github.png`, `docs/geral.png`, `docs/calendario.png`.

- [ ] **Step 1:** Registrar o defeito: `linux/docs/ia.png` mostra "Sem dados de cota" em Claude e Gemini.
- [ ] **Step 2:** `fake-api.py` responde também a `GET /api/oauth/usage` (sessão 38%, semana 24%) e `GET /api/oauth/profile` (plano Max).
- [ ] **Step 3:** O `enable()` do `probe` troca `https://api.anthropic.com/` por `http://127.0.0.1:18765/` em `Soup.Message.new`, e o
  `disable()` devolve a função original.
- [ ] **Step 4:** O `run.sh` grava `$TMP/.claude/.credentials.json` com token de exemplo e um chat de hoje em `$TMP/.gemini/tmp/site/chats/`,
  e tira `CLAUDE_CONFIG_DIR` do ambiente.
- [ ] **Step 5:** Roteiro da gravação: repouso, `PermissionRequest` de `git push`, `Permitir uma vez` depois da trava de 600 ms,
  confirmação, ilha na aba IA, aba GitHub, ilha fechada.
- [ ] **Step 6:** `social.png` pelo `ScreenshotArea` de 1280×640 com a ilha na aba IA.
- [ ] **Step 7:** `cd linux && npm run screenshots`. Esperado: nenhuma linha de erro do Frodo depois de `log:`.
- [ ] **Step 8:** Olhar cada PNG e uma folha de quadros do GIF: cotas nos três assistentes, nenhum card carregando, limites de tamanho.

### Task 2: Guia do Linux e CONTRIBUTING

**Files:**
- Create: `linux/CONTRIBUTING.md`
- Modify: `linux/README.md`, `linux/CLAUDE.md`, `CLAUDE.md`

**Interfaces:**
- Produces: âncoras `linux/CONTRIBUTING.md#imagens` e `linux/README.md#sessões-do-claude-code`.

- [ ] **Step 1:** Mover sem reescrever "Do código-fonte", "Scripts", "Imagens" e "Estrutura" para o `CONTRIBUTING.md`, com os caminhos
  relativos ajustados.
- [ ] **Step 2:** "Sessões do Claude Code" começa por Configurações › IA › Claude Code › Instalar hook; o JSON fica no `<details>` como
  alternativa; os arquivos em `$XDG_RUNTIME_DIR/frodo` vão para "Como o hook funciona" no `CONTRIBUTING.md`.
- [ ] **Step 3:** Índice do guia sem as seções que saíram e com link para o `CONTRIBUTING.md`.
- [ ] **Step 4:** `linux/CLAUDE.md` e `CLAUDE.md` apontam para o arquivo novo onde falam de estrutura e scripts.
- [ ] **Step 5:** Comparar as linhas removidas do guia com o `CONTRIBUTING.md`. Esperado: só faltam as reescritas no Step 2.

### Task 3: README da raiz e metadata

**Files:**
- Modify: `README.md`, `linux/metadata.json`

**Interfaces:**
- Consumes: imagens da Task 1, âncoras da Task 2.

- [ ] **Step 1:** Escrever o README na ordem da spec: apresentação, demo, diferenciais, instalar, conheça, Linux e macOS, contribuindo,
  licença.
- [ ] **Step 2:** `description` do `metadata.json`: "Dynamic island para o GNOME Shell: aprove pedidos do Claude Code e do Codex, veja cotas de
  IA e controle o sistema pela pílula."

### Task 4: Conferência

- [ ] **Step 1:** Verificar todo link relativo e toda âncora de `README.md`, `linux/README.md`, `linux/CONTRIBUTING.md`, `macos/README.md` e
  dos `CLAUDE.md`. Esperado: nenhum quebrado.
- [ ] **Step 2:** `cd linux && npm run check`. Esperado: tudo verde.
- [ ] **Step 3:** Renderizar o README da raiz como o GitHub e olhar em largura de desktop e de celular.
- [ ] **Step 4:** Deixar prontos, sem aplicar, a descrição e os tópicos do repositório; aplicar só depois do merge.
