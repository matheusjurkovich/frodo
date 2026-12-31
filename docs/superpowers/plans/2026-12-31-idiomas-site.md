# Site em sete idiomas: plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A landing page em inglês, português, espanhol, japonês, alemão, francês e coreano, uma página estática por idioma.

**Architecture:** O `index.html` vira modelo com `{{area.chave}}`. O `build.mjs` junta o modelo com `i18n/<idioma>.js` e escreve `dist/index.html`
(inglês) e `dist/<idioma>/index.html`. CSS, JavaScript, fontes e imagens são os mesmos para todas.

**Tech Stack:** HTML, CSS, JavaScript (módulos ES), `node --test`, GitHub Actions e Pages.

**Spec:** `docs/superpowers/specs/2026-12-31-idiomas-site-design.md`

## Global Constraints

- Sem dependência npm e sem pedido a servidor de terceiros.
- Até 300 KB por página aberta, fontes incluídas.
- Nenhum texto fora de `i18n/`. Sem comentário em código.
- Português igual ao de hoje, palavra por palavra.
- Termos de cada idioma: tabela da `2026-12-31-idiomas-design.md`.
- A branch sai da que traz os quatro catálogos novos da extensão; o merge espera a release deles.

## Review Focus

- `localStorage` bloqueado: a raiz abre em inglês ou no idioma do navegador, sem erro (Task 3).
- Escolheu English num navegador em português: a raiz fica em inglês nas próximas visitas (Task 3).
- Servida em `/frodo/` e em `/`: links, ícones e capas funcionam nas duas, porque todo caminho é relativo (Task 1).
- Sem JavaScript: as sete páginas mostram frases e instalação em sequência, e o seletor abre (Task 4).
- Tela de 390 px em alemão e francês: a pílula cabe na largura (Task 4).

---

### Task 1: Modelo, textos e build

**Files:** Create `site/i18n/languages.js`, `site/i18n/{en,pt,es,ja,de,fr,ko}.js`, `site/tests/languages.test.js`; Modify `site/index.html`, `site/build.mjs`, `site/tests/build.test.js`, `site/tests/content.test.js`

**Interfaces (Produces):**

- `languages.js`: `LANGUAGES: {code, name, folder, locale}[]`, inglês primeiro com `folder: ''`; `chooseLanguage(saved, preferred, known) → code`
- `build.mjs`: `render(template, texts) → string` (lança erro com o caminho da chave que falta e da que sobra); `pages() → Map<caminho, html>`; `build() → dist`

- [ ] **Step 1: testes que falham**
  - `render('{{a.b}}', {a: {}})` rejeita `/a\.b/`; `render('{{a.b}}', {a: {b: 'x', c: 'y'}})` rejeita `/a\.c/`
  - `dist/index.html` tem `<html lang="en">`; `dist/pt/index.html` tem `lang="pt-BR"`; as sete existem, sem `{{` sobrando
  - toda página tem os sete `hreflang`, `x-default` na raiz e `canonical` próprio
  - todo arquivo citado existe, a partir da pasta da página; peso por página até 300 KB
  - o texto visível de `dist/pt/index.html` é o do `index.html` de hoje, fora o seletor
- [ ] **Step 2:** `npm test` vermelho
- [ ] **Step 3:** modelo, build e textos. O build põe `../` nos caminhos relativos das páginas em pasta
- [ ] **Step 4:** `npm test` verde; commit `feat: site pages in seven languages`

### Task 2: Textos do app

**Files:** Create `site/app-texts.js`; Modify `site/tests/build.test.js`, `.github/workflows/site.yml` (`linux/src/shared/i18n/**` e `linux/src/shared/format.ts` nos `paths`)

**Interfaces (Produces):** `appTexts(code) → objeto` com as chaves que o modelo cita em `{{app.…}}`, lidas do catálogo da extensão

- [ ] **Step 1:** teste: a página em alemão mostra "Einmal erlauben" e "Do., 31. Dez."; a em japonês, "12月31日(木)"
- [ ] **Step 2:** `registerHooks` do `node:module` troca `.js` por `.ts` nos imports do catálogo; verde

### Task 3: Seletor e primeira visita

**Files:** Modify `site/index.html`, `site/css/page.css`, `site/js/stage.js`, `site/js/island.js`, `site/build.mjs`, `DESIGN.md`

- [ ] **Step 1: testes que falham:** `chooseLanguage(null, ['it-IT', 'fr-CA'], códigos)` → `fr`; `(null, ['fi'], …)` → `en`; `('en', ['pt-BR'], …)` → `en`; `('xx', ['pt-BR'], …)` → `pt`. Só `dist/index.html` traz o desvio
- [ ] **Step 2:** `<details>` com links; clicar grava a escolha; clicar fora e Esc fecham. Faixas, cores e rótulos saem do bloco JSON da página
- [ ] **Step 3:** frases em japonês marcadas com `<wbr>` onde a linha pode quebrar; coreano com `word-break: keep-all`
- [ ] **Step 4:** verde; commit

### Task 4: Conferência e docs

- [ ] **Step 1:** Chrome, Firefox e WebKit, sete idiomas, 1440, 1024 e 390 px, com e sem JavaScript: medir pílula, ilha e botão que passem da largura, texto cortado e linha que quebra dentro de palavra. Olhar as telas
- [ ] **Step 2:** `CLAUDE.md` da raiz (onde mora o texto), `README.md` (link para `/frodo/pt/`) e seção "Site" do `DESIGN.md`
- [ ] **Step 3:** PR com assignee, em inglês
