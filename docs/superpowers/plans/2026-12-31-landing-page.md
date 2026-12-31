# Landing page: plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Uma página animada que mostra a pílula reagindo, a ilha aberta e o comando de instalação.

**Architecture:** O `index.html` traz todo o texto, as pílulas e a ilha, e funciona sem JavaScript como página comum. Com JavaScript, as
cenas ocupam um palco fixo, e uma forma preta, movida por mola, recebe a pílula de cada frase, a ilha ou a instalação. Quando trocar de
cena, como a mola anda e o que o player faz são módulos sem DOM; `island.js` e `main.js` só aplicam o resultado.

**Tech Stack:** HTML, CSS, JavaScript (módulos ES), `node --test`, GitHub Actions e Pages.

**Spec:** `docs/superpowers/specs/2026-12-31-landing-page-design.md`

## Global Constraints

- Sem dependência npm e sem pedido a servidor de terceiros.
- Primeiro carregamento com até 300 KB, fontes incluídas.
- Texto em pt-BR, todo no `index.html`. Sem comentário em código.
- Cores, raios e fontes da pílula e da ilha saem do `DESIGN.md`; o que é só da página entra na seção "Site" dele.
- Dados de exemplo, sem artista real, número de usuários, depoimento ou consumo de RAM.
- Prettier com a configuração do `linux/`.
- Commit, push e GitHub Pages só quando o dono pedir.

## Review Focus

- Sem JavaScript ou com erro nele: frases, ilha e instalação aparecem em sequência.
- Aba que ficou em segundo plano e volta: a mola não dispara com um intervalo enorme (teste na Task 1).
- Quem usa teclado aperta Permitir uma vez: o foco não se perde quando a pílula some.
- Janela baixa ou estreita (1024 × 600, 390 × 844): ilha e instalação cabem na tela.
- Comando ou `.dmg` mudou no README: o teste do site falha (teste na Task 2).

---

### Task 1: Regras sem DOM

**Files:** Create `site/package.json` (`type: module`, scripts `test` e `build`), `site/js/scenes.js`, `site/js/spring.js`, `site/js/player.js`; Test `site/tests/{scenes,spring,player}.test.js`

**Interfaces (Produces):**

- `sceneAt(scrolled: number, room: number, count: number): number` e `scrollFor(scene: number, room: number, count: number): number`
- `PILL_SPRING`, `CALM_SPRING: {stiffness, damping}`; `advance(body, speed, aim, spring, seconds): boolean` altera `body` e `speed` e diz se
  ainda há movimento
- `createPlayer(tracks): {track, at, playing, toggle(), skip(step), tick()}`; `clock(seconds): string`

- [ ] **Step 1:** testes de `scenes`: rolagem antes do início dá 0 e depois do fim dá a última; `sceneAt(scrollFor(i))` devolve `i` para
      todas as cenas; sem espaço para rolar dá 0. Ver falhar, implementar, ver passar.
- [ ] **Step 2:** testes de `spring`: chega ao alvo e para; a mola da pílula passa do alvo; a calma nunca passa; um intervalo de 5 s não
      joga a forma para longe do alvo. Ver falhar, implementar, ver passar.
- [ ] **Step 3:** testes de `player`: `clock(163)` é `2:43`; pausado não anda; no fim da faixa vai para a próxima do zero; voltar da primeira
      vai para a última; trocar de faixa volta a tocar. Ver falhar, implementar, ver passar.

### Task 2: Fontes, ícones, letreiro e build

**Files:** Create `site/build.mjs`, `site/fonts/*`, `site/img/*`, `site/icons/wifi.svg`; Modify `.gitignore`; Test `site/tests/build.test.js`, `site/tests/content.test.js`

**Interfaces (Produces):** `build(): Promise<string>` monta `site/dist/` e devolve o caminho; `dist/icons.svg` tem um `<symbol id="nome">` por
ícone citado como `icons.svg#nome`.

- [ ] **Step 1:** testes: todo `icons.svg#nome` citado existe no `icons.svg`; ícone citado que não existe faz o build falhar com o nome dele;
      o que o navegador baixa ao abrir soma até 300 KB; nenhum `src`, `href` de estilo ou `url()` aponta para fora.
- [ ] **Step 2:** testes de conteúdo: o comando `curl` e o endereço do `.dmg` do `index.html` são os do `README.md`.
- [ ] **Step 3:** baixar as fontes com os eixos fixos, gerar o SVG do letreiro e implementar o build.

### Task 3: Página e ilha

**Files:** Create `site/index.html`, `site/css/page.css`, `site/css/island.css`, `site/js/island.js`, `site/js/main.js`

**Interfaces:** Consumes Task 1 e 2. Produces `createIsland(root): {show(page), height(page)}` e `renderPlayer(player, roots)`.

- [ ] **Step 1:** `index.html` e CSS sem JavaScript: as cenas em sequência, legíveis.
- [ ] **Step 2:** `main.js`: palco, forma, fundo, foco e os cliques listados na spec.
- [ ] **Step 3:** os testes da Task 2 passam com a página completa.

### Task 4: CI e docs

**Files:** Create `.github/workflows/site.yml`; Modify `DESIGN.md` (seção "Site"), `CLAUDE.md`, `README.md`, `GLOSSARY.md`

- [ ] **Step 1:** workflow com testes e build no PR e publicação na `master`, com `paths` em `site/**`, `shared/icons/**` e `README.md`.
- [ ] **Step 2:** docs, e `npm run check` do `linux/` continua verde.

### Task 5: Conferência

- [ ] **Step 1:** Chrome, Firefox e WebKit em 1440 × 900, 1024 × 600 e 390 × 844, sem erro no console e sem rolagem lateral.
- [ ] **Step 2:** cliques da spec, teclado, movimento reduzido, sem JavaScript e fps.
- [ ] **Step 3:** revisão por um agente novo e correções.
