# Extensão em sete idiomas: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a extensão do GNOME fala inglês, português, espanhol, japonês, alemão, francês e coreano, segue o idioma e o formato de hora do computador e troca de idioma na hora.

**Architecture:** um catálogo tipado por idioma em `src/shared/i18n/`, lido por uma ligação viva `t` na hora de mostrar o texto. `Localization` (em `src/app/`) aplica idioma e formato de hora antes dos serviços nascerem e manda refazer só a interface quando mudam. Textos nativos do GNOME são trocados no controle emprestado e devolvidos com ele.

**Tech Stack:** TypeScript 6, GJS (GNOME Shell 50), St/Clutter, `Intl`, gettext do GNOME só para consulta, Jasmine no `gjs`.

**Spec:** `docs/superpowers/specs/2026-12-31-idiomas-design.md`

**Fora deste plano:** as seções "Docs de uso (PR 3)" e "Docs de contribuição (PR 4)" da spec. Elas citam os rótulos da tela, então ganham plano próprio (`2026-12-31-idiomas-docs.md`) quando os textos daqui fecharem.

## Global Constraints

- Comandos rodam em `linux/`. Pronto é cada teste novo visto vermelho e depois verde, com `npm run check` verde.
- Sem comentário em código, teste, CSS, XML ou shell. Sem dependência nova em runtime.
- Import só desce: `app → pill, tabs → features → settings → shared`. Constante em `<módulo>.const.ts`, tipo em `<módulo>.types.ts`. API privada do shell só em `src/shared/shell-internals.ts`.
- Linha do pacote com no máximo 200 caracteres (`tools/pack.sh`). Texto maior é quebrado com `+`.
- Texto em português não muda. Os specs atuais são a prova: a frase esperada neles não se altera.
- Frase com número ou nome é uma função inteira por idioma, nunca pedaços colados no código.
- Erro de programação (`throw` que só vai ao log): inglês direto no código, fora do catálogo.
- Termos e tratamento de cada idioma: tabela "Tom e termos" da spec, valor por valor.
- Commits em inglês, Conventional Commits, minúsculos, com `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`. Nome de teste novo em inglês.
- PRs com `--assignee @me`.

## Review Focus

1. **Espaço invisível do `Intl`** ("3:42 p. m." e "182 mil" vêm com U+00A0 ou U+202F): o texto sai com espaço comum. Teste na Task 2.
2. **Computador sem idioma definido** (`LANG=C`, lista `['C']`) ou com nome estranho (`['pt_BR.UTF-8@latin', '']`): inglês no primeiro caso, português no segundo, sem erro. Teste na Task 1.
3. **Trocar o idioma com um erro na tela** (player que falhou, perfil sem login): a mensagem que já existia aparece no idioma novo. Testes nas Tasks 4 e 5.
4. **Rede ou aparelho com nome igual a um texto do GNOME** (rede chamada "Bluetooth"): só o rótulo que o GNOME escreveu como texto fixo é trocado; nome de rede e de aparelho fica. Conferência no Step 4 da Task 10, porque a regra depende do ator.
5. **GNOME reescreve o rótulo enquanto está emprestado** (muda o modo de energia com a ilha aberta): o texto novo também é trocado, e a devolução restaura o mais recente, não o do momento do empréstimo. Teste na Task 10.

## Mapa de arquivos

| Arquivo                                                                   | Papel                                                               |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `src/shared/i18n/language.const.ts`, `.types.ts`, `.ts`                   | Idiomas, locales, nomes e a escolha a partir da lista do computador |
| `src/shared/i18n/en.ts`, `pt.ts`, `es.ts` (depois `ja`, `de`, `fr`, `ko`) | Um catálogo por idioma                                              |
| `src/shared/i18n/catalog.types.ts`                                        | `Catalog`, tirado do inglês                                         |
| `src/shared/i18n/i18n.ts`                                                 | `t`, `language()`, `setLanguage()`                                  |
| `src/shared/format.ts`                                                    | Hora 12/24, números, tokens e datas no idioma atual                 |
| `src/app/localization.ts`                                                 | Aplica idioma e formato de hora e avisa quando mudam                |
| `src/tabs/settings/language-picker.ts`                                    | Lista de idiomas em Configurações › Geral                           |
| `src/shared/native-texts.const.ts`, `native-texts.ts`                     | Frases do GNOME conhecidas e a troca de uma por outra, sem shell    |
| `src/shared/ui/native-labels.ts`                                          | Aplica a troca nos rótulos emprestados e devolve                    |

Áreas do catálogo: `format`, `common`, `tabs`, `meters`, `ai`, `github`, `spotify`, `system`, `meetings`, `pill`, `app`, `general`, `calendar`, `mixer`, `notifications`, `performance`, `workspaces`, `settings`, `native`. `common` guarda o que duas áreas ou mais usam com o mesmo sentido (Cancelar, Voltar, Fechar, Tentar de novo, Abrir).

---

# PR 1: inglês, português e espanhol

### Task 1: Escolha do idioma e catálogo

**Files:**

- Create: `src/shared/i18n/language.const.ts`, `language.types.ts`, `language.ts`, `language.spec.ts`, `en.ts`, `pt.ts`, `es.ts`, `catalog.types.ts`, `i18n.ts`, `i18n.spec.ts`
- Modify: `tests/setup.ts`, `tests/fixtures.ts`, `eslint.config.js`

**Interfaces:**

- Produces:
  - `LANGUAGES = ['en', 'pt', 'es'] as const`; `LOCALES: Record<Language, string>` (`en-US`, `pt-BR`, `es-ES`); `LANGUAGE_NAMES: Record<Language, string>` (`English`, `Português`, `Español`)
  - `type Language = (typeof LANGUAGES)[number]`; `type LanguageChoice = 'auto' | Language`; `type Catalog = typeof en`
  - `resolveLanguage(choice: LanguageChoice, systemNames: readonly string[]): Language`
  - `systemLanguage(systemNames: readonly string[]): string` (código do primeiro nome que não é `C` nem `POSIX`, ou `en`)
  - `export let t: Catalog`; `setLanguage(next: Language): void`; `language(): Language`
  - `inLanguage<T>(next: Language, run: () => T): T` em `tests/fixtures.ts`: troca, roda e volta para `pt`, mesmo com exceção

- [ ] **Step 1: Testes que falham**, em `language.spec.ts` e `i18n.spec.ts`

```ts
it('follows the first system language frodo speaks', () => {
  expect(resolveLanguage('auto', ['pt_BR.UTF-8', 'pt_BR', 'pt', 'C'])).toBe('pt');
  expect(resolveLanguage('auto', ['pt_PT', 'pt', 'C'])).toBe('pt');
  expect(resolveLanguage('auto', ['it_IT', 'it', 'es_ES', 'es', 'C'])).toBe('es');
  expect(resolveLanguage('auto', ['pt_BR.UTF-8@latin', ''])).toBe('pt');
});
it('falls back to english', () => {
  for (const names of [['fi_FI', 'fi', 'C'], ['C'], []]) expect(resolveLanguage('auto', names)).toBe('en');
});
it('keeps an explicit choice', () => {
  expect(resolveLanguage('es', ['pt_BR', 'pt'])).toBe('es');
});
it('tells the language of the computer even when frodo does not speak it', () => {
  expect(systemLanguage(['fi_FI.UTF-8', 'fi', 'C'])).toBe('fi');
  expect(systemLanguage(['C'])).toBe('en');
});
it('reads the catalog at the time of use', () => {
  const cancel = (): string => t.common.cancel;
  expect(inLanguage('en', cancel)).toBe('Cancel');
  expect(inLanguage('es', cancel)).toBe('Cancelar');
  expect(cancel()).toBe('Cancelar');
  expect(inLanguage('en', () => t.common.back)).toBe('Back');
});
```

- [ ] **Step 2:** `npm test`. Esperado: falha de módulo que não existe.
- [ ] **Step 3:** implementar os arquivos. O catálogo nasce só com `common` (`cancel`, `back`, `close`, `open`, `retry`, `openSettings`…, conforme o uso das tasks seguintes for pedindo). `en` é objeto comum, sem `as const`, para os textos terem tipo `string`. `tests/setup.ts` chama `setLanguage('pt')`.
- [ ] **Step 4: ESLint.** No bloco `syntax` de `src/**/*.const.ts`, recusar `ImportDeclaration[source.value=/i18n\/i18n/]` com a mensagem "Constante é avaliada antes do idioma; leia t onde o texto aparece.". Provar: um `import {t}` temporário em `tabs.const.ts` faz `npm run lint` falhar; desfazer.
- [ ] **Step 5:** `npm run check` verde.
- [ ] **Step 6: Commit** `feat: typed catalog and language choice`

### Task 2: Números, datas e hora no idioma e no formato do GNOME

**Files:**

- Modify: `src/shared/format.ts`, `format.const.ts`, `format.spec.ts`, `meter.ts`, `meter.const.ts`, `consumption.ts`, `src/shared/ui/segmented.ts`, `src/pill/peek-view.ts`, `src/tabs/claude/limits-card.ts`, `src/tabs/settings/peek-group.ts`, `src/features/gemini/gemini-usage.ts`, `src/features/spotify/spotify.ts`, `src/features/claude/claude-usage.ts`

**Interfaces:**

- Consumes: `t`, `language()`, `LOCALES`, `inLanguage`
- Produces, em `format.ts`:
  - `setHour12(value: boolean): void` (começa `false`)
  - `formatClock(date?: Date, showSeconds?: boolean): string` (mesma assinatura; substitui `clockTime` e os três `format('%H:%M')`)
  - `formatHour(hour: number): string` (rótulo do gráfico: `14h` ou `2 PM`)
  - `formatNumber(n: number, digits?: number): string` (substitui `toLocaleString('pt-BR')`, `decimal` e a vírgula de `formatAmount`)
  - `formatTokens(n: number): string` pelo `Intl` compacto, `maximumFractionDigits` 0 abaixo de `1e6` e 1 daí em diante
  - `formatDayMonth(date: Date): string` (gráfico de 30 dias)
- Catálogo `format`: `weekdays`, `weekdaysLong`, `months`, `date(weekday, day, month)`, `now`, `hour(hour)` e as durações `seconds(n)`, `minutes(n)`, `hours(n)`, `hoursMinutes(h, m)`, `days(n)`, `daysHours(d, h)`

- [ ] **Step 1: Testes que falham**, em `format.spec.ts`

```ts
const afternoon = new Date(2026, 11, 31, 15, 42, 7);
it('writes dates the way each language does', () => {
  expect(inLanguage('en', () => formatDate(afternoon))).toBe('Thu, Dec 31');
  expect(inLanguage('es', () => formatDate(afternoon))).toBe('Jue, 31 dic');
  expect(inLanguage('en', () => formatDayMonth(afternoon))).toBe('12/31');
  expect(formatDayMonth(afternoon)).toBe('31/12');
});
it('shortens token counts per language with plain spaces', () => {
  const counts = (): string[] => [182_000, 1_500_000, 2_100_000_000].map(formatTokens);
  expect(inLanguage('en', counts)).toEqual(['182K', '1.5M', '2.1B']);
  expect(inLanguage('es', counts)).toEqual(['182 mil', '1,5 M', '2100 M']);
  expect(counts()).toEqual(['182 mil', '1,5 mi', '2,1 bi']);
});
it('follows the 12 hour clock whatever the language', () => {
  setHour12(true);
  expect(formatClock(afternoon)).toBe('3:42 PM');
  expect(formatClock(afternoon, true)).toBe('3:42:07 PM');
  expect(formatClock(new Date(2026, 0, 1, 0, 5))).toBe('12:05 AM');
  expect(formatHour(14)).toBe('2 PM');
  expect(inLanguage('es', () => formatClock(afternoon))).toBe('3:42 p. m.');
  setHour12(false);
  expect(inLanguage('en', () => formatClock(afternoon))).toBe('15:42');
  expect(formatHour(9)).toBe('09h');
});
```

E em `meter.spec.ts`: `resetNote` com reinício daqui a 2 h 10 min dá `Resets in 2 h 10 min` em inglês, e com reinício em outro dia usa o relógio de 12 h quando `setHour12(true)`. Cada spec que liga 12 h desliga num `afterEach`.

- [ ] **Step 2:** `npm test`. Esperado: falhas nos nomes novos e nos textos em inglês.
- [ ] **Step 3:** implementar. Todo texto do `Intl` passa por `replace(/\s/g, ' ')`. Um `Intl.DateTimeFormat`/`NumberFormat` por combinação de locale e opções, guardado em `Map`: o relógio roda a cada segundo. `WEEKDAYS` e `MONTHS` saem das constantes. `clockTime` some e os usos passam a `formatClock(new Date(ms))`.
- [ ] **Step 4:** `grep -rnE "'pt-BR'|%H:%M|clockTime" src --include='*.ts'` só acha `LOCALES`, `spotify-client.const.ts` (Task 5) e specs. `npm run check` verde, com os textos em português dos specs antigos intactos.
- [ ] **Step 5: Commit** `feat: dates, numbers and clock follow the language and the gnome clock format`

### Task 3: Preferência, `Localization` e troca na hora

**Files:**

- Create: `src/app/localization.ts`, `localization.types.ts`, `localization.spec.ts`
- Modify: `schemas/org.gnome.shell.extensions.frodo.gschema.xml`, `src/settings/schema-values.const.ts`, `schema-values.types.ts`, `frodo-settings.ts`, `frodo-settings.spec.ts`, `src/shared/desktop-interface.const.ts`, `src/extension.ts`, `src/app/services.ts`, `src/app/island-manager.ts`, `src/app/panel-content.ts`, `src/app/island.ts`

**Interfaces:**

- Consumes: `resolveLanguage`, `setLanguage`, `setHour12`
- Produces:
  - Chave `language` (`s`, `<choices>` `auto`, `en`, `pt`, `es`, padrão `auto`); `LANGUAGE_CHOICES`; `settings.language: LanguageChoice`
  - `CLOCK_FORMAT_KEY = 'clock-format'`
  - `class Localization { constructor(deps: {settings: FrodoSettings; interfaceSettings: Gio.Settings; systemNames: () => readonly string[]; changed: () => void}); destroy(): void }`: aplica no construtor e chama `changed` só quando o idioma resolvido ou o formato de hora mudou de fato
  - `createServices(settings: FrodoSettings, disposables)` (recebe pronto, em vez do `Gio.Settings`)
  - `IslandManager.rebuild(): void`: guarda se alguma ilha está aberta nas Configurações e em qual monitor, refaz tudo e a reabre em Configurações › Geral
  - `PanelContent.settingsOpen: boolean` e `PanelContent.showSettings(section: SectionId): void`

- [ ] **Step 1: Testes que falham.** `frodo-settings.spec.ts`: padrão `auto`, grava `es`. `localization.spec.ts`, com `createSettings()` e `shellSettings` do schema de interface (stub novo em `tests/shell/org.gnome.desktop.interface.gschema.xml` só com `clock-format`):

```ts
it('applies the language and clock of the computer before anything is built', () => {
  create({names: ['es_ES', 'es'], clock: '12h'});
  expect(language()).toBe('es');
  expect(formatClock(new Date(2026, 0, 1, 15, 42))).toBe('3:42 p. m.');
});
it('warns once when the choice changes the language', () => {
  const {settings, changed} = create({names: ['pt_BR', 'pt'], clock: '24h'});
  settings.language = 'en';
  expect(language()).toBe('en');
  expect(changed).toHaveBeenCalledTimes(1);
});
it('stays quiet when auto and the choice mean the same language', () => {
  const {settings, changed} = create({names: ['pt_BR', 'pt'], clock: '24h'});
  settings.language = 'pt';
  expect(changed).not.toHaveBeenCalled();
});
it('warns when gnome changes the clock format and stops after destroy', () => {
  const {localization, clock, changed} = create({names: ['pt_BR', 'pt'], clock: '24h'});
  clock.set_string('clock-format', '12h');
  expect(changed).toHaveBeenCalledTimes(1);
  localization.destroy();
  clock.set_string('clock-format', '24h');
  expect(changed).toHaveBeenCalledTimes(1);
});
```

- [ ] **Step 2:** `npm test`. Esperado: falha por módulo e chave que não existem.
- [ ] **Step 3:** implementar. Em `extension.ts`, `Localization` nasce antes de `createServices`, com `GLib.get_language_names()`. `changed` agenda `islands.rebuild()` com `Timer.once(0)`, porque a troca vem de um clique num ator que será destruído; o timer é do escopo da UI (`#startUi`), então tela bloqueada não refaz nada. `IslandManager` reaproveita `#clear` e `#reconcile`. Na reabertura: `island.open('key')`, `content.showSettings('general')`, foco no seletor (Task 9).
- [ ] **Step 4:** `npm run check` e `npm run smoke` verdes.
- [ ] **Step 5: Commit** `feat: language setting applied live without restarting services`

### Task 4: Textos de cotas e assistentes

**Files:**

- Modify: `src/shared/meter.ts`, `src/shared/consumption.ts`, `src/features/claude/*.ts`, `src/features/codex/codex-usage.ts`, `src/features/gemini/gemini-usage.ts`, `gemini-service.ts`, `src/app/quota-readings.ts`, `stylesheet.css:922`, e os specs desses módulos

**Interfaces:**

- Produces:
  - Catálogo `meters` e `ai`
  - `ProfileUsage.error: string | null` continua texto. Por dentro, o serviço guarda `Message = (() => string) | null` (`src/shared/i18n/catalog.types.ts`), e `profiles`/`active` montam o objeto na leitura
  - `UsageWindow` troca `label: string` por `name: WindowName` (`{kind: string | null; model: string | null; surface: string | null}`), com `windowLabel(window: UsageWindow): string`
  - `Spend.used` e `Spend.limit` viram `Money | null` (`{amount: number; digits: number; currency: string | null}`), com `moneyLabel(money: Money): string`
  - `SessionState.step` continua texto; passos do Frodo são gravados como `STEP_THINKING = 'frodo:thinking'` e `STEP_COMPACTING = 'frodo:compacting'`, e `stepLabel(step: string): string` traduz na leitura. Todos os usos de `state.step` para mostrar passam por ela
  - `ModelFamily` troca `'Outro'` por `'other'`; `.frodo-model-outro` vira `.frodo-model-other`
  - `projectName(...)` devolve `''` para pasta desconhecida; o rótulo `t.ai.otherProject` entra no `summarize`

- [ ] **Step 1: Testes que falham**

```ts
it('shows an existing error in the new language', async () => {
  const claude = await signedOutService();
  expect(claude.profiles[0]?.error).toBe('Sem login do Claude Code neste perfil.');
  expect(inLanguage('en', () => claude.profiles[0]?.error)).toBe('This profile is not signed in to Claude Code.');
});
it('names quota windows and money in the current language', () => {
  const [session] = normalizeWindows({five_hour: {utilization: 10, resets_at: null}});
  expect(inLanguage('en', () => windowLabel(session!))).toBe('5-hour window');
  expect(inLanguage('en', () => moneyLabel({amount: 1234, digits: 2, currency: 'USD'}))).toBe('USD 12.34');
  expect(moneyLabel({amount: 1234, digits: 2, currency: 'USD'})).toBe('USD 12,34');
});
it('translates the thinking step but never a tool step', () => {
  expect(inLanguage('en', () => stepLabel(STEP_THINKING))).toBe('Thinking');
  expect(stepLabel(STEP_COMPACTING)).toBe('Compactando contexto');
  expect(inLanguage('en', () => stepLabel('Bash npm test'))).toBe('Bash npm test');
});
it('groups files from an unknown gemini folder under a translated name', () => {
  expect(inLanguage('en', () => summaryOf(cell({project: ''})).projects[0]?.label)).toBe('other');
});
it('keeps quota notices whole in each language', () => {
  expect(inLanguage('en', () => quotaNotices(calm, high).notices[0]?.body)).toBe('Claude: 92% of the 5 h quota');
});
```

- [ ] **Step 2:** `npm test` vermelho pelos nomes novos.
- [ ] **Step 3:** implementar, movendo para o catálogo todo texto de `features/claude`, `codex`, `gemini`, `meter.ts` e `quota-readings.ts`. `STALE_USAGE_MESSAGE` some; o spec que a importa passa a comparar com a frase. Os specs que liam a frase no dado guardado (passo da sessão, rótulo da janela, projeto "outro") passam a lê-la pela função nova, com a mesma frase esperada. `claudeErrorMessage` e `projectionNote` continuam devolvendo texto. No 403, a mensagem da API passa como veio.
- [ ] **Step 4:** `npm run check` verde; `grep -rn "outro" stylesheet.css src --include='*.ts' --include='*.css'` só acha catálogo e specs em português.
- [ ] **Step 5: Commit** `feat: quota and session texts in the chosen language`

### Task 5: Textos de Spotify, GitHub, sistema e reuniões

**Files:**

- Modify: `src/features/spotify/*.ts`, `src/features/github/*.ts`, `src/features/system/*.ts`, `src/features/meetings/*.ts`, `src/features/workspaces/workspaces.ts`, `src/features/media/*.ts` e os specs

**Interfaces:**

- Produces:
  - Catálogo `spotify`, `github`, `system`, `meetings`, `workspaces`
  - `SpotifyService.error`/`notice`, `SoloistService.error` e `GitHubService.errorMessage` continuam `string | null`; os campos privados guardam `Message`
  - `SpotifyApiError` ganha `readonly kind: SpotifyErrorKind`; quem mostrava `error.message` passa a guardar `() => t.spotify.errors[kind]`
  - `SpotifyItem.title` fica `''` quando o Spotify não manda nome; `itemTitle(item: SpotifyItem): string` resolve o rótulo
  - `loginPage(): string` no lugar da constante HTML de `spotify-client.const.ts`, com `lang` do idioma atual

- [ ] **Step 1: Testes que falham**, um por campo guardado: criar o serviço com o fake que já existe no spec, provocar a falha em português, ler a mesma instância em inglês.

```ts
expect(inLanguage('en', () => soloist.error)).toBe('Could not download the player. Check your connection and try again.');
expect(inLanguage('en', () => spotify.notice)).toBe('No Spotify open to play on.');
expect(inLanguage('en', () => github.errorMessage)).toBe('unexpected response');
expect(inLanguage('en', () => itemTitle({...track, title: ''}))).toBe('Untitled track');
expect(inLanguage('en', () => loginPage())).toContain('<html lang="en-US">');
expect(inLanguage('en', () => alertTitle(conflict))).toBe('frodo#12 has a conflict');
expect(inLanguage('en', () => batteryAlert('none', {percent: 5, charging: false, full: false, plugged: false}).notice?.[1])).toBe(
  '5% left. Plug in now.',
);
```

E um caso em que o GitHub manda a própria mensagem de erro: ela aparece igual em inglês e em português.

- [ ] **Step 2:** `npm test` vermelho.
- [ ] **Step 3:** implementar. As constantes de frase (`UNSUPPORTED`, `NO_DEVICE`, `ERROR_TEXT`, `KIND_LABELS`…) saem dos `*.const.ts`. Nomes no chaveiro usam `t` na hora de gravar.
- [ ] **Step 4:** `npm run check` verde.
- [ ] **Step 5: Commit** `feat: service messages in the chosen language`

### Task 6: Pílula, cabeçalho e notificações

**Files:**

- Modify: `src/pill/*.ts`, `src/app/header.ts`, `power-menu.ts`, `power-menu.const.ts`, `tab-bar.ts`, `tab-bar.const.ts`, `github-notifier.ts`, `quota-alerts.ts`, `src/settings/tabs.const.ts`, `tabs.ts`, `src/shared/ui/*.ts`, `src/extension.ts` e os specs

**Interfaces:**

- Produces:
  - Catálogo `pill`, `app`, `tabs`
  - `tabLabel(id: TabId): string` em `src/settings/tabs.ts`; `TAB_LABELS` some; `TAB_SPECS` perde `label`, e a barra usa `t.tabs.short[id]` (Áreas, Volume) ou `t.tabs.full[id]`
  - `quotaAccessibleName(item, reading)` usa uma frase por idioma: `t.pill.quotaReading({item, percent, remaining, level})`

- [ ] **Step 1: Testes que falham**

```ts
it('reads a quota aloud as one sentence per language', () => {
  const reading = {percent: 42, level: 'warn', remaining: true} as const;
  expect(quotaAccessibleName('claude-session', reading)).toBe('Sessão do Claude: 42% da cota de 5 h restante, nível alto');
  expect(inLanguage('en', () => quotaAccessibleName('claude-session', reading))).toBe(
    'Claude session: 42% of the 5 h quota left, high level',
  );
});
it('describes the queue in the current language', () => {
  expect(inLanguage('en', () => queueLabel([recording, meeting]))).toBe('2 more in line: screen recording, meeting soon');
});
```

- [ ] **Step 2:** vermelho. **Step 3:** implementar. **Step 4:** `npm run check` e `npm run smoke` verdes.
- [ ] **Step 5: Commit** `feat: pill, header and notifications in the chosen language`

### Task 7: Abas

**Files:**

- Modify: `src/tabs/{general,calendar,workspaces,claude,notifications,performance,mixer,github,spotify}/*.ts` e os specs

**Interfaces:**

- Produces: catálogo `general`, `calendar`, `workspaces`, `notifications`, `performance`, `mixer`, mais o que falta de `ai`, `github` e `spotify`. Tabelas com `id` e `label` (`FILTERS`, `PERIODS`, `SORTS`, `KIND_OPTIONS`) ficam só com o `id` e a ordem; a página monta `{id, label: t.<área>.<tabela>[id]}`

- [ ] **Step 1: Testes que falham** para as regras puras destas pastas que devolvem frase (`provider-usage.ts`, `github-gate.ts`, `device-heading.ts`, `ai-section-rules.ts` fica para a Task 8): um caso em inglês cada, com singular e plural onde houver contagem.
- [ ] **Step 2:** vermelho. **Step 3:** implementar. **Step 4:** `npm run check` e `npm run smoke` verdes.
- [ ] **Step 5: Commit** `feat: tabs in the chosen language`

### Task 8: Configurações

**Files:**

- Modify: `src/tabs/settings/*.ts` e os specs

**Interfaces:**

- Produces: catálogo `settings`, com uma subárea por seção (`general`, `screen`, `pill`, `tabs`, `ai`, `github`, `spotify`, `agenda`). `SECTIONS` perde `label`. Números dentro de frase usam `formatNumber`: `t.settings.ai.geminiLimitHint(formatNumber(1000), formatNumber(1500), formatNumber(2000))`

- [ ] **Step 1: Testes que falham:** `ai-section-rules.ts` em inglês, e a frase dos limites do Gemini com `1,000` em inglês e `1.000` em português.
- [ ] **Step 2:** vermelho. **Step 3:** implementar. **Step 4:** `npm run check` e `npm run smoke` verdes.
- [ ] **Step 5: Commit** `feat: settings in the chosen language`

### Task 9: Lista de idiomas

**Files:**

- Create: `src/tabs/settings/language-picker.ts`
- Modify: `src/tabs/settings/general-section.ts`, `general-section.types.ts`, `settings-page.ts`, `src/app/panel-content.ts`, `src/app/island-manager.ts`, `stylesheet.css` (só tokens do `DESIGN.md`)

**Interfaces:**

- Consumes: `islandMenu`, `LANGUAGES`, `LANGUAGE_NAMES`, `settings.language`, `IslandManager.rebuild`
- Produces: `class LanguagePicker implements Component { constructor(island: IslandHandle, settings: FrodoSettings); focus(): void }`; `SettingsPage` passa a receber `island: IslandHandle`; `SettingsPage.focusLanguage(): void`, chamado na reabertura

- [ ] **Step 1:** implementar como cola fina, no molde de `mixer/device-picker.ts`: botão com o idioma atual, menu com Automático e os idiomas, marca no escolhido. Primeiro grupo de Geral, com a dica `t.settings.general.languageHint`.
- [ ] **Step 2: Conferir no shell headless** (1440x900, probe): abrir Configurações › Geral, escolher English pelo menu. Esperado: a ilha continua aberta em Settings › General, com foco no seletor, e o log sem `JS ERROR`. Repetir por teclado (Enter, setas, Enter).
- [ ] **Step 3: Conferir que nada se perde:** com um pedido de permissão aberto pelo hook e uma sessão na lista, trocar o idioma. Esperado: os dois continuam.
- [ ] **Step 4:** `npm run check` e `npm run smoke` verdes.
- [ ] **Step 5: Commit** `feat: language picker in general settings`

### Task 10: Controles do GNOME no idioma do Frodo

**Files:**

- Create: `src/shared/native-texts.const.ts`, `native-texts.types.ts`, `native-texts.ts`, `native-texts.spec.ts`, `src/shared/ui/native-labels.ts`
- Modify: `src/shared/shell-internals.ts`, `src/tabs/general/native-controls.ts`, `src/tabs/calendar/calendar-page.ts`, `docs/adr/0004-controles-nativos-emprestados.md` (na raiz)

**Interfaces:**

- Consumes: `systemLanguage`, `language()`, `t.native`
- Produces:
  - `NATIVE_TEXTS: readonly {id: NativeTextId; msgid: string; context?: string; plural?: string}[]`: títulos e estados dos sete blocos, cabeçalhos e ações fixas dos menus, textos fixos do calendário (`Today`, `Yesterday`, `Tomorrow`, `No Events`, `All Day`, `Previous month`, `Next month`). As frases saem de `ui/status/{network,bluetooth,powerProfiles,doNotDisturb,rfkill,nightLight,darkMode,volume,brightness}.js`, `ui/calendar.js` e `ui/dateMenu.js` do GNOME 50
  - `nativeTranslator(lookup: NativeLookup, texts: Record<NativeTextId, string>): (shown: string) => string | null`: tradução do Frodo para um texto que o GNOME mostrou, ou `null` se não é um dos conhecidos. `%d` e `%s` do msgid casam com o valor e voltam no mesmo lugar
  - `class NativeText { constructor(original: string, translate); shown: string; update(text: string): void; readonly original: string }`: guarda o último texto do GNOME de um rótulo, que é o devolvido
  - `relabel(root: Clutter.Actor, translate, skip: (label: St.Label) => boolean): Disposer` em `native-labels.ts`: rótulos e nomes acessíveis de `root`, inclusive os que nascem depois
  - `nativeLookup(): NativeLookup` em `shell-internals.ts`, sobre `Gettext.dgettext`, `dpgettext` e `dngettext` do domínio `gnome-shell`

- [ ] **Step 1: Testes que falham**

```ts
const lookup = fakeLookup({'All Networks': 'Todas as redes', '%d Connected': '%d conectados', Bluetooth: 'Bluetooth'});
const translate = nativeTranslator(lookup, texts({allNetworks: 'All networks', devicesConnected: '%d connected'}));
it('finds the frodo text for a text gnome wrote', () => {
  expect(translate('Todas as redes')).toBe('All networks');
  expect(translate('3 conectados')).toBe('3 connected');
});
it('leaves names from outside alone', () => {
  expect(translate('Casa 5G')).toBeNull();
});
it('gives back the latest text gnome wrote', () => {
  const text = new NativeText('Balanceado', translate);
  text.update('Desempenho');
  expect(text.original).toBe('Desempenho');
});
it('does not take its own text as if gnome had written it', () => {
  const text = new NativeText('Todas as redes', translate);
  text.update(text.shown);
  expect(text.original).toBe('Todas as redes');
});
```

- [ ] **Step 2:** vermelho.
- [ ] **Step 3:** implementar a regra e depois a cola. Só liga quando `systemLanguage(GLib.get_language_names()) !== language()`. O empréstimo registra `relabel` nos blocos, nas caixas dos menus e no overlay, e o descarte vem antes de o ator voltar. `skip` ignora rótulos de item de rede e de aparelho (nome vindo de fora), pela classe do item em `shell-internals.ts`. O resumo "Mais ajustes" passa o título pelo mesmo tradutor. No calendário, o mês e a data do dia escolhido vêm de `t.calendar.monthTitle(date)` e `t.calendar.dayTitle(date)`, e as letras dos dias, de `t.format.weekdayLetters`, na ordem da semana do computador; tudo em `styleCalendar`, que já é desfeito na devolução.
- [ ] **Step 4: Conferir no shell headless** com `LANGUAGE=pt_BR` e o Frodo em inglês e depois em espanhol: abas Geral (com o menu do Wi-Fi e o do som abertos) e Calendário sem português; depois de fechar a ilha, o menu rápido e o calendário do GNOME em português. Com o Frodo em Automático, nenhum rótulo é tocado. Pelo `probe`, renomear um item da lista de redes para "Configurações de Bluetooth": ele não é trocado.
- [ ] **Step 5:** uma linha no ADR 0004 sobre a troca de texto. `npm run check` e `npm run smoke` verdes.
- [ ] **Step 6: Commit** `feat: borrowed gnome controls speak the chosen language`

### Task 11: Guardas, mensagem do hook, metadados e regras

**Files:**

- Create: `src/shared/i18n/catalogs.spec.ts`
- Modify: `eslint.config.js`, `tools/smoke.sh`, `metadata.json`, `CLAUDE.md`, `CONTRIBUTING.md`, `README.md`, e na raiz `README.md`, `PRODUCT.md`, `CLAUDE.md`, `release-please-config.json`, `shared/hooks/claude-session.sh`, `shared/hooks/claude-session.test.sh`, `macos/Tests/FrodoPlatformTests/HookIntegrationTests.swift`, `linux/README.md:178`

**Interfaces:**

- Produces: `SAME_TEXT: Record<Exclude<Language, 'en'>, readonly string[]>` em `catalogs.const.ts` (caminhos do catálogo em que o texto igual ao inglês é certo)

- [ ] **Step 1: Teste do catálogo:** percorre os três, compara folha a folha com o inglês e falha listando os caminhos iguais que não estão em `SAME_TEXT`; também falha com texto vazio. Provar: copiar uma frase inglesa para `es.ts` deixa vermelho; desfazer.
- [ ] **Step 2: ESLint:** recusar `Literal` e `TemplateElement` com letra acentuada, japonesa ou coreana em `src/**` fora de `shared/i18n/` e dos specs. Corrigir o que ele achar.
- [ ] **Step 3: Smoke:** com o `probe`, ligar a extensão e gravar `language` em cada valor do schema, esperando 1 s. Esperado: `estado: ACTIVE`, `erros do frodo: 0`.
- [ ] **Step 4: Hook:** primeiro os dois testes com `Denied from the Frodo island.`, vermelhos (`sh ../shared/hooks/claude-session.test.sh`); depois o script. O teste do macOS roda no CI.
- [ ] **Step 5: Textos:** `metadata.json` com "The interface is available in English, Portuguese and Spanish."; a mesma informação nas frases de `README.md` e `PRODUCT.md` que dizem "só em português"; regra "Texto de UI em pt-BR, direto no código" do `linux/CLAUDE.md` vira "Texto de UI só nos catálogos de `src/shared/i18n/`"; commits e nomes de teste novos em inglês nos dois `CLAUDE.md`; `release-please-config.json` com "Features", "Bug fixes" e "Performance"; como corrigir uma tradução no `CONTRIBUTING.md`.
- [ ] **Step 6:** `npm run check`, `npm run smoke` e `npm run pack -- 0.0.0-ci` verdes. Apagar os zips gerados.
- [ ] **Step 7: Commits** `fix: deny message from the hook in english`, `chore: guard catalogs against untranslated text`, `docs: language rules and english commits`

### Task 12: Conferência visual e PR 1

- [ ] **Step 1:** roteiro temporário no scratchpad, sobre `tools/headless.sh` e o `probe`: para `en`, `pt` e `es`, capturar as nove abas, as oito seções e a pílula em repouso, com permissão, falha, reunião, GitHub e volume. Repetir a pílula em 12 h.
- [ ] **Step 2:** olhar cada imagem. Texto cortado, sobreposto ou em outro idioma vira correção na task dona, com commit próprio. As de português são comparadas com as da `master`: iguais, fora o grupo Idioma.
- [ ] **Step 3:** `npm run check` e `npm run smoke` verdes; abrir o PR 1 com assignee, em inglês, com o que mudou e o que não foi testado.

---

# PR 2: japonês, alemão, francês e coreano

Começa com o PR 1 na `master`.

### Task 13: Quatro catálogos

**Files:**

- Create: `src/shared/i18n/ja.ts`, `de.ts`, `fr.ts`, `ko.ts`
- Modify: `language.const.ts`, `i18n.ts`, o schema, `schema-values.const.ts`, `catalogs.const.ts`, `format.spec.ts`, `language.spec.ts`, `metadata.json`, `README.md` e `PRODUCT.md` da raiz, `linux/README.md`, `linux/CONTRIBUTING.md`

**Interfaces:**

- Produces: `LANGUAGES = ['en', 'pt', 'es', 'ja', 'de', 'fr', 'ko'] as const`; locales `ja-JP`, `de-DE`, `fr-FR`, `ko-KR`; nomes `日本語`, `Deutsch`, `Français`, `한국어`

- [ ] **Step 1: Testes que falham**

```ts
const cases = [
  ['ja', '12月31日(木)', ['18万', '150万', '21億'], '午後3:42'],
  ['de', 'Do., 31. Dez.', ['182.000', '1,5 Mio.', '2,1 Mrd.'], '3:42 PM'],
  ['fr', 'Jeu. 31 déc.', ['182 k', '1,5 M', '2,1 Md'], '3:42 PM'],
  ['ko', '12월 31일 (목)', ['18만', '150만', '21억'], '오후 3:42'],
] as const;
for (const [code, date, tokens, clock] of cases)
  it(`formats dates, tokens and time in ${code}`, () => {
    setHour12(true);
    expect(inLanguage(code, () => formatDate(afternoon))).toBe(date);
    expect(inLanguage(code, () => [182_000, 1_500_000, 2_100_000_000].map(formatTokens))).toEqual([...tokens]);
    expect(inLanguage(code, () => formatClock(afternoon))).toBe(clock);
  });
it('offers every language the schema accepts', () => {
  expect(schemaChoices('language')).toEqual(['auto', ...LANGUAGES]);
});
```

- [ ] **Step 2:** `npm run typecheck` e `npm test` vermelhos.
- [ ] **Step 3:** escrever os quatro catálogos, um commit por idioma (`feat: japanese`, `feat: german`, `feat: french`, `feat: korean`). `formatHour` em alemão usa `2 PM`, sem o "Uhr" que o `Intl` põe.
- [ ] **Step 4: Segunda leitura:** para cada idioma, um revisor que não viu a tradução lê o catálogo ao lado do inglês e aponta erro de sentido, termo fora da tabela da spec e tratamento errado. Permitir, Negar, Esquecer, Remover e Encerrar são conferidos um a um.
- [ ] **Step 5:** `metadata.json`, README e `PRODUCT.md` com os sete idiomas; README e `CONTRIBUTING.md` dizem que ja, de, fr e ko não tiveram revisão de falante fluente e apontam o arquivo a corrigir. `npm run check` e `npm run smoke` verdes.

### Task 14: Conferência visual e PR 2

- [ ] **Step 1:** o roteiro da Task 12 com `ja`, `de`, `fr` e `ko`. Olhar cada imagem: alemão pela largura; japonês e coreano por glifo faltando (quadradinho), quebra de linha e altura da linha nos botões e na pílula.
- [ ] **Step 2:** corrigir largura só com tokens do `DESIGN.md`; reabrir `en` e `pt` se o CSS mudou.
- [ ] **Step 3:** abrir o PR 2 com assignee. Depois dele, escrever o plano das docs.
