# CLAUDE.md — frodo

Guia deste repositório para o Claude Code.

## Propósito

Extensão do GNOME Shell 50 (Wayland) em TypeScript: uma dynamic island no topo da tela. Fechada, é a pílula (hora, bateria,
RAM, mídia tocando, uso do Claude Code, Codex e Gemini CLI e atividades como gravação, reunião e música). Aberta, é a ilha com as abas
Geral, Calendário, Áreas de trabalho, IA, Notificações, Desempenho, Mixer, GitHub e Spotify (Áreas, Mixer e Desempenho desligadas por padrão; com até 5 abas todas mostram o nome no cabeçalho, com mais só a selecionada), mais configurações e menu de energia. Roda dentro do `gnome-shell`, sem processo extra (exceção: o Spotify Soloist, player opcional da aba Spotify).
Produto, abas e prioridade da pílula: `README.md` (desta pasta); scripts, imagens, hook por dentro e fontes de dados:
`CONTRIBUTING.md`. Este diretório é a versão Linux do monorepo; o guia geral está em `../CLAUDE.md`.

## Layout

Código agrupado por camada e domínio. Import só desce: `app → pill, tabs → features → settings → shared`.

| Caminho                   | Papel                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/extension.ts`        | `enable`/`disable`: ícones, `createServices`, barra do topo, ilhas e atalhos (roda também no `unlock-dialog`: serviços seguem vivos e a UI sai)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `src/app/`                | A ilha: `services.ts` (`FrodoServices`, `createServices`), `island.ts` (compõe `island-motion`, `island-pointer`, `island-placement`, `island-presence`, `island-surface`; a decisão da espiada da hora fica em `peek-cycle.ts` e a de abrir e fechar por hover, borda de cima, fechar sozinha e menu aberto em `hover-intent.ts`, ambas testadas sem shell; `island-pointer` só liga os sinais do St), `island-manager.ts`, idioma e formato de hora (`localization.ts`: aplica antes dos serviços e refaz só a UI quando mudam), cabeçalho, barra de abas, menu de energia, barra do topo, monitores, notificador do GitHub (`github-notifier.ts`, fonte sem banner)                                                                                                                                                                                                                                                                 |
| `src/pill/`               | Pílula: visão ociosa, visão de atividade, feed, prioridade, política de cada tipo de atividade (`activity-kinds.const.ts`: quanto tempo fica, se é sobreposição, se fura a cobertura, se fica ao abrir a ilha), o que torna duas atividades a mesma (`activity-subject.ts`: assunto e detalhes de cada tipo num `switch` só; `sameSubject` troca no lugar, `sameActivity` decide se é nova), ícone de cada item de texto (`TEXT_ITEM_ICONS`), texto e origem do pedido de permissão e quando a trava de clique renova (`shown-request.ts`: `requestText`, `requestOrigin` e `requestPlace`, lido pelo `AllowGuard` da `ActivityView`), regra do item Mídia tocando (`media-item.ts`), fila (`+N`), falhas (`fault.ts`: `pickFault`) e estilo de fundo efetivo (`surface-style.ts`: alto contraste vira Sólido)                                                                                                                         |
| `src/tabs/<aba>/`         | Uma pasta plana por aba: `general`, `calendar`, `workspaces`, `claude` (aba IA), `notifications`, `performance`, `mixer`, `github`, `spotify`, `settings` (uma `<seção>-section.ts` por seção)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `src/features/<domínio>/` | Regra pura (`<assunto>.ts`) e serviço (`<assunto>-service.ts`, `claude-client.ts`) de cada fonte de dados: `claude`, `codex`, `gemini`, `github` (`github-client.ts`: GraphQL pelo `Soup` e token pelo `libsecret`), `media`, `meetings` (inclui `calendar-accounts`: contas do GNOME Online Accounts que pedem atenção), `notifications`, `spotify` (`spotify-client.ts`: Web API pelo `Soup`, login PKCE com `Soup.Server` só no login, refresh token pelo `libsecret`; `soloist-service.ts`: player do frodo, o Spotify Soloist oficial, por `Gio.Subprocess`, com os controles pelo websocket local dele quando o frodo é o dispositivo ativo; `frodo-mpris-service.ts`: publica o player do frodo como MPRIS enquanto o Soloist roda, para teclas de mídia), `system` (inclui `wifi-failure`: falha do Wi-Fi pelo NetworkManager; `background-apps`: apps da bandeja e do portal de segundo plano; `battery-alert`), `workspaces` |
| `src/settings/`           | GSettings tipado (`frodo-settings.ts`), valores do schema, perfis do Claude, atalho, abas                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `src/shared/`             | Textos da UI (`i18n/`: um catálogo por idioma, `t` e `setLanguage`), frases do GNOME conhecidas (`native-texts.ts`), `Emitter`, `Disposables`, `Timer`, formatação, geometria, curva de mola (`spring.ts`), espiada da hora (`peek.ts`), reordenar (`reorder.ts`), `readTextFile`, `fileId`, `listDirectory` e `modifiedMs` (`files.ts`), `parseJson` e guardas de JSON (`json.ts`), `logUnlessCancelled` (`log.ts`), leitura incremental de arquivo (`scan-files.ts`), demanda de poll/scan (`scan-gate.ts`), `Level`, `IslandHandle` (`island-handle.types.ts`), `shell-internals.ts` (inclui `wirelessToggle()`), lançador de terminal (`terminal.ts`), alvo de aba (`tab-target.types.ts`), consumo (`consumption.ts`), cotas (`meter.ts`), provedores de IA (`ai-provider.const.ts`)                                                                                                                                              |
| `src/shared/ui/`          | Componentes St: botões, cards, layout, anel, barra de segmentos, segmentado, switch, tile de provedor, quebra de linha (`Wrap`), arrastar para reordenar (`drag-reorder.ts`), ícones, `ActorLoan`, movimento (`motion.ts`), quanto a animação dura (`motion-scale.ts`: único lugar que lê o "Movimento reduzido", as animações e a lentidão do GNOME), vidro (`glass.ts`), indicador deslizante (`sliding-indicator.ts`), menu da ilha (`island-menu.ts`), carregando no botão (`runBusy` em `buttons.ts`: gira o ícone sem parar enquanto a promessa roda), esqueleto de carregamento (`skeleton.ts`), adiar mudança de layout para antes do próximo quadro (`next-frame.ts`), texto do GNOME no idioma do Frodo enquanto o controle está emprestado (`native-labels.ts`), cor do tema no Cairo (`cairo.ts`), aviso de falha das abas (`fault-banner.ts`), ícone simbólico ou colorido (`symbolic-icon.ts`)                           |
| `src/types/`              | Declarações que faltam nos `@girs`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `tests/`                  | Runner Jasmine (`entry.js` acha todo `*.spec.ts`), polyfills e fixtures                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `tools/`                  | `headless.sh`: preparo e execução do shell headless isolado, comum aos scripts; `smoke.sh`: headless isolado liga, desliga e religa; `devkit.sh`: shell aninhado ao vivo; `screenshots/`: imagens da doc                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `docs/`                   | Imagens do README (`*.png`, `demo.gif`) em inglês e, em `pt-BR/`, em português, geradas por `npm run screenshots`; não edite à mão                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `stylesheet.css`          | Todo o visual (cor só existe aqui)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `schemas/`                | Schema do GSettings                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `../shared/hooks/`        | `claude-session.sh`: hook do Claude Code, Codex e Gemini CLI (argumento `codex` ou `gemini`; sem argumento, Claude) que grava o estado de cada sessão e, no `PermissionRequest`, espera e devolve a decisão da ilha (compartilhado com o macOS; o build o copia para `dist/hooks/`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `../shared/icons/`        | SVG simbólicos (`frodo-<nome>-symbolic.svg`), compartilhados com o macOS                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `../docs/superpowers/`    | Specs e planos (redesign, arquitetura)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

## Regras inegociáveis

| Regra                                                                                                                                                                                                                                                                                                                 | Onde é verificada                                                                                |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Import só desce: `app → pill, tabs → features → settings → shared`                                                                                                                                                                                                                                                    | ESLint (`no-restricted-imports`)                                                                 |
| Em `features/`, só `*-service.ts` e `*-client.ts` importam `gi://` ou `resource://` (import de tipo pode); o resto tem teste                                                                                                                                                                                          | ESLint (`no-restricted-imports`)                                                                 |
| Feature não importa outra feature; aba não importa outra aba (o comum vai para `shared/`)                                                                                                                                                                                                                             | ESLint (`no-restricted-imports`)                                                                 |
| Aba fala com a ilha só pelo `IslandHandle` (`src/shared/island-handle.types.ts`)                                                                                                                                                                                                                                      | ESLint (aba não importa `app/`)                                                                  |
| Serviço não conhece a UI; a UI assina eventos tipados (`Emitter`)                                                                                                                                                                                                                                                     | ESLint (camadas e `shared/ui`)                                                                   |
| Todo `connect`, timer e patch do `enable()` é desfeito no `disable()` por `Disposables`                                                                                                                                                                                                                               | `npm run smoke` (religa), revisão                                                                |
| API privada do shell só em `src/shared/shell-internals.ts`                                                                                                                                                                                                                                                            | revisão                                                                                          |
| Controle do sistema (Wi-Fi, Bluetooth, sliders, calendário) é o nativo emprestado (`ActorLoan`), nunca reimplementado; exceção: o Mixer, que fala direto com o `Gvc` porque não há controle nativo por app                                                                                                            | revisão                                                                                          |
| Cor só no `stylesheet.css`; desenho em Cairo lê do tema (`get_theme_node()`); destaque é `-st-accent-color`                                                                                                                                                                                                           | revisão                                                                                          |
| Cor, tamanho de fonte (12, 14, 18, 24) e raio do `stylesheet.css` só com valores do `../DESIGN.md`                                                                                                                                                                                                                    | `tools/design-tokens.test.sh`                                                                    |
| Fundo opaco do `stylesheet.css` tem versão `.frodo-surface-glass` (Fosco e Translúcido)                                                                                                                                                                                                                               | `tools/glass.test.js`                                                                            |
| Anel de foco (`:focus` com sombra interna) tem fundo onde ser pintado, no próprio seletor ou no `:focus`                                                                                                                                                                                                              | `tools/focus.test.js`                                                                            |
| Animação segue o GNOME por `motion-scale.ts`: `springEase` já usa, `ease` e `ease_property` recebem `paced({…})`                                                                                                                                                                                                      | ESLint (`no-restricted-syntax`)                                                                  |
| Card que lê disco ou D-Bus periodicamente só roda visível (`whileMapped`)                                                                                                                                                                                                                                             | revisão                                                                                          |
| Sem comentário em código, teste, CSS, XML e shell script (só diretiva de ferramenta e o `unlock-dialog` do `disable()`, exigido pelo extensions.gnome.org)                                                                                                                                                            | ESLint (`.ts`), revisão (resto)                                                                  |
| Texto de UI só nos catálogos (`src/shared/i18n/<idioma>.ts`), lido por `t` na hora de mostrar; nunca em constante de módulo, nem frase montada em pedaços                                                                                                                                                             | ESLint (letra acentuada e `t` em `*.const.ts`), `catalogs.spec.ts` (tradução esquecida), revisão |
| Sem dependência npm em runtime e sem processo residente; processo curto só por ação do usuário (`git`, `gh`, `tar`) ou pelo hook. Exceção: o Spotify Soloist (player do frodo), filho da extensão, liga só quando o usuário toca algo ou pareia e desliga no `disable()`, ao desconectar, ao remover e por ociosidade | revisão                                                                                          |
| Tipos estritos, `import type` para tipo, sem `console`, `===`                                                                                                                                                                                                                                                         | `npm run typecheck`, `npm run lint`                                                              |
| Constante de módulo (`NOME_EM_MAIÚSCULA`) em `<módulo>.const.ts`; `interface`/`type` em `<módulo>.types.ts`, ao lado do módulo                                                                                                                                                                                        | ESLint (`no-restricted-syntax`)                                                                  |
| Sem `any`, nem explícito nem vazando de API não tipada                                                                                                                                                                                                                                                                | ESLint (`strictTypeChecked`)                                                                     |
| Leitura de arquivo é assíncrona (`readTextFile`); `GLib.file_get_contents` só em teste (o extensions.gnome.org aponta a síncrona)                                                                                                                                                                                     | ESLint (`no-restricted-syntax`)                                                                  |

## Onde mora

Responda na ordem; o primeiro "sim" decide.

1. Regra pura de um domínio (parse, cálculo, prioridade)? → `src/features/<domínio>/<assunto>.ts` + `<assunto>.spec.ts`.
2. Fala com GNOME, D-Bus, disco ou rede e avisa por evento? → `src/features/<domínio>/<assunto>-service.ts`.
3. Chave do GSettings ou valor gravado nela? → `src/settings/`.
4. Só uma aba usa? → `src/tabs/<aba>/`. Só a pílula? → `src/pill/`.
5. Casca da ilha (cabeçalho, abas, menu de energia, posição, monitores, composição)? → `src/app/`.
6. Genérico, sem domínio, usado por dois ou mais? → `src/shared/` (componente St em `src/shared/ui/`).
7. API privada do shell? → `src/shared/shell-internals.ts`, e só lá.
8. Tipo que falta nos `@girs`? → `src/types/*.d.ts`.

Constante e tipo do módulo `x.ts` moram ao lado dele, em `x.const.ts` (só `const`) e `x.types.ts` (só `type`/`interface`). Módulo
que só tem tipo ou constante vira só esse arquivo (`island-handle.types.ts`, `ai-provider.const.ts`). Objeto com comportamento
(funções) não é constante: nome em camelCase e fica no módulo (`codexModels`).

Serviço novo: crie em `features/`, acrescente o campo em `FrodoServices` e a linha em `createServices` (`src/app/services.ts`).
Quem precisa dele recebe pelo construtor.

## Textos

- Texto novo entra nos catálogos de todos os idiomas no mesmo commit; o `tsc` acusa o que falta, porque o tipo sai do `en.ts`.
- Frase com número ou nome é função inteira por idioma. Tabela por tipo usa as mesmas chaves do tipo (`t.tabs[id]`).
- Serviço não guarda frase pronta: guarda `Message` (`() => string`) ou o motivo, e o getter público devolve o texto. Objeto com getter de texto não pode ser copiado com `...`, que congela o idioma.
- Hora, número, data e duração saem de `shared/format.ts`, que segue o idioma e o formato de 12 ou 24 h do GNOME.
- Frase nova do GNOME num controle emprestado: acrescente em `native-texts.const.ts` (o msgid do shell) e em `t.native`. Rótulo que guarda nome de fora (rede, aparelho, evento) entra em `holdsOutsideName` (`shell-internals.ts`), que o `relabel` consulta.

## Armadilhas do St

- `min-height` no CSS **substitui** a altura mínima calculada, não é piso. Como o `St.Viewport` da ilha dimensiona o conteúdo
  rolável pela altura mínima, uma caixa com `min-height` mais baixa que o conteúdo é esmagada quando a página rola. Para altura
  mínima de linha, use um filho fixo (`frodo-settings-strut`), nunca `min-height` em caixa com conteúdo variável.
- `Clutter.BinLayout` só respeita `x_align`/`y_align` do filho com `x_expand`/`y_expand`; sem isso, centraliza. Página ou
  conteúdo que precisa ficar no topo leva `y_align: START` e `y_expand: true`.
- `y_expand` de um filho vaza para todos os pais (`needs_expand`), e a folga de layout vai parar neles. Componente que só usa
  expand para preencher o próprio `BinLayout` (`SegmentBar`) corta o vazamento com `y_expand: false` explícito; senão a altura
  animada por `reveal`/`follow` treme.
- Altura ou largura fracionária durante uma animação faz os pais arredondarem para cima e para baixo a cada quadro, e o
  vizinho treme 1 px. `springEase` anima `width` e `height` em inteiros (`PIXEL_PROPERTIES`); não anime tamanho por fora dele.
- Altura fixa (`height`) também vira altura mínima, e o `max-height` do St só limita a natural. Animar a altura fixa do scroll
  da ilha fazia a ilha aberta passar do teto durante a troca de aba; por isso `morphSize(…, within)` anima a altura natural e
  limita o alvo ao que cabe no pai (`fitInside`).
- Mexer em layout (posição, tamanho, `show`, trocar filho de pai) dentro de `notify::allocation`, `notify::width` ou
  `notify::height` acontece no meio da passada de layout: o ator só é alocado no quadro seguinte, o Clutter avisa "Can't
  update stage views … needs an allocation" e o quadro sai com o ator fora do lugar. Adie com `beforeNextFrame`
  (`shared/ui/next-frame.ts`); `translation_*` e máscara podem ficar no handler.
- No desligamento, o shell destrói o `Main.layoutManager.uiGroup` sem chamar `disable()`, e os serviços seguem emitindo.
  O `extension.ts` derruba a UI no `destroy` do `uiGroup`, antes dos filhos morrerem; componente novo não precisa tratar isso.
- `ease()` do shell só acha a transição de propriedade sem `_` no nome: `rotationAngleZ` não recebe `repeatCount`. Para girar
  sem parar, use `spin()` (`motion.ts`), que cria a `PropertyTransition` direto.
- `box-shadow: inset` só é pintado em ator com borda ou fundo de alfa maior que zero. Anel de foco em controle transparente precisa
  de um fundo no `:focus` (`overlay-hairline`).
- Dentro de um grab o St não move o foco sozinho: quem segura o grab chama `global.focus_manager.navigate_from_event(event)` no
  `key-press-event` e registra o grupo com `add_group` (`island.ts`, como o `modalDialog.js` do shell).
- Com layout pendente, `actor.x` e `actor.y` devolvem 0, e ator novo tem posição transformada `NaN`. Para medir, leia
  `actor.allocation` ou chame `get_allocation_box()` antes, que força o layout (é o que a ilha faz ao rolar até o foco).
- Tirar um ator do pai derruba o foco do teclado, e o `Wrap` faz isso ao quebrar a linha. Nas configurações, lista que se refaz
  usa um `itemWrap` fixo com `setItems` (recriar o `Wrap` encolhe a página e a rolagem pula) e `keepFocus`
  (`tabs/settings/keep-focus.ts`), que devolve o foco ao botão do mesmo lugar.
- A Ubuntu variável do sistema é mais fina que a do Google Fonts que o canvas usa: o 400 e o 500 do `../DESIGN.md` são 500 e 600 no
  `stylesheet.css`. Mono fica em 400.
- `St.PolicyType.EXTERNAL` esconde a barra de rolagem e mantém a rolagem; `AUTOMATIC` faz a barra aparecer e sumir quando a
  altura muda (o pisca ao abrir um submenu).
- `row` com `y_align: START` mede a própria altura sem largura definida, e texto que quebra conta como uma linha só. Por isso o
  `panel-content.ts` põe `request_mode: Clutter.RequestMode.HEIGHT_FOR_WIDTH` em toda página.
- Filho escondido enquanto tem pai volta visível ao ser tirado e recolocado (`show_on_set_parent` continua `true`). Chame `hide()`
  depois do `remove_child`, como o `packGrid`.

## Padrões de código

- **Componente:** classe com `readonly actor` e `destroy()` (`Component` em `src/shared/ui/lifecycle.types.ts`). O pai destrói os
  filhos no próprio `destroy()`. Monte com as fábricas de `layout.ts`, `card.ts` e `buttons.ts` (`column`, `row`, `wrappedLabel`, `card`,
  `cardTitle`, `gate`, `contentButton`, `iconButton`, `textButton`, `chip`) e `island-menu.ts` (`islandMenu`, para `PopupMenu` da ilha) antes de `new St.*` solto.
- **Serviço:** `extends Emitter<{changed: []}>`, estado exposto por getter, `destroy()` que para timers, cancela I/O e chama
  `clearListeners()`. Resposta assíncrona que chega depois é descartada pelo `#cancellable` (`Gio.Cancellable`, cancelado no
  `destroy()` e passado a toda operação que aceita um) ou pelo contador que já separa pedidos (`#run`, `#session`), nunca por
  flag `#destroyed`: o guia do extensions.gnome.org a desaconselha. Emitir depois do `clearListeners()` não faz nada, então
  `emit` não precisa de guarda.
- **Erro:** `catch` sem registro só quando o valor de volta já conta a história (arquivo que pode não existir, processo que
  sumiu). JSON de fora passa por `parseJson` e arquivo por `readTextFile`, sem `try` em volta; falha que não
  devia acontecer vai para `logUnlessCancelled` (`shared/log.ts`)
- **Descarte:** `Disposables` para tudo que precisa ser desfeito; sinal GObject com `disposables.signal(obj, obj.connect(…))`;
  objeto com `destroy()` com `disposables.own(new X())`.
  Timer com `Timer` (`once`, `every`), nunca `GLib.timeout_add` solto; timer de campo é `disposables.own(new Timer())`, sem `stop()` manual no `destroy()`.
  Cada provedor de IA expõe `meters(now)` (`MeterSource`, em `shared/meter.types.ts`); quem precisa dos medidores chama o serviço, sem `switch` por provedor. Cada `Meter` traz o `level` decidido pelo provedor (Claude: `displayLevel`; Codex e Gemini: `meterLevel`); a UI e o aviso de cota (`quotaNotices`, pelo `level` da `QuotaReading`) só leem, e a porcentagem mostrada é sempre `shownMeterPercent`. Se o item de cota da pílula aparece (o do Claude sempre, os outros só com o assistente ligado) é `quotaItemShown` (`pill/closed-items.ts`), usado pelo rotativo, pela leitura e pelo segmento.
- **Dependências:** por construtor, numa interface `<Nome>Dependencies`. Ações para cima por callback (`actions: {close,
openTab}`). Nada global além de `Main` e `global` do shell.
- **Empréstimo de widget nativo:** `ActorLoan` tira o ator do Quick Settings ou do calendário e devolve na ordem original ao
  fechar. Widget emprestado precisa de toda propriedade visual no CSS do Frodo (o tema do usuário restiliza o nativo).
- **Nomes:** arquivo em kebab-case; classe CSS `frodo-<componente>[-<parte>]`; constante de tempo com a unidade
  (`OPEN_DELAY_MS`, `MEMORY_SECONDS`).
- **Imports:** relativos, terminando em `.js` (o `tsc` não reescreve alias e o GJS carrega o caminho literal).
- **Prettier:** 4 espaços, largura 140, aspas simples, sem espaço dentro das chaves, vírgula final.

## Testes

- Jasmine no `gjs`: `tests/entry.js` lista todo `src/**/*.spec.ts`, o esbuild empacota e o `gjs` executa. Não há lista
  para manter.
- Spec ao lado do arquivo que testa, com o mesmo nome base (`claude-usage.ts` → `claude-usage.spec.ts`). Helper usado por dois
  specs vai para `tests/fixtures.ts` (`createSettings`, `Changes`, `waitFor`, `tmpDir`, `writeFile`, `fakeTimers`).
- O `entry.js` troca `resource:///org/gnome/shell/**/<nome>.js` por `tests/shell/<nome>.ts` e `gi://Shell`, `Meta`, `Clutter`,
  `St`, `UPowerGlib` e `Gvc` por `tests/shell/<Namespace>.ts` (stub que falta quebra o build). O spec importa o mesmo stub para
  configurar e inspecionar; stub só tem o que algum código testado toca. Schemas de fora do Frodo ficam em
  `tests/shell/*.gschema.xml` (`shellSettings()`).
- Serviço de D-Bus recebe a conexão pelo construtor; o spec usa `PrivateBus` (`tests/fixtures.ts`), um `dbus-daemon` próprio,
  nunca o barramento real. Timer longo: espie `Timer.prototype.every` e chame o callback, sem esperar.
- `tsconfig.json` é o de desenvolvimento (código + specs, tipos do Jasmine); `tsconfig.build.json` compila só o código.
- Regra pura testada direto. Serviço testado com fakes; `createSettings()` (`tests/fixtures.ts`) usa o schema compilado em
  `.build/` com backend em memória.
- Nome de teste novo em inglês, descrevendo o comportamento; os antigos em pt-BR ficam. `tests/setup.ts` põe o idioma em português, e `inLanguage('en', …)` (`tests/fixtures.ts`) testa outro.
- UI St não tem teste unitário: confira no shell headless (abaixo).
- Ciclo de TDD e caracterização: `../CLAUDE.md`, seção TDD. Lógica presa em código St sai para um módulo testável sem shell antes do teste.

## Comandos

Todos rodam dentro de `linux/`.

```shell
npm ci               # também instala o hook commit-msg (husky)
npm run check        # typecheck + lint + prettier + testes + testes de shell (hook, get.sh, tokens do DESIGN.md, vidro e foco)
npm test             # só os testes (Jasmine no gjs)
npm run build        # tools/build.sh: src/ -> dist/ (JS formatado, sem *.types.js) e logos em .build/logos/
npm run smoke        # build + gnome-shell headless isolado: liga, troca de idioma com a ilha aberta e fechada, desliga e religa; falha se não ficar ACTIVE
npm run format       # Prettier
./install.sh         # build e link de dist/ em ~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io
sh get.sh            # quem usa: baixa e instala a última release linux-v* (curl … | sh); teste: sh tools/get.test.sh
npm run pack -- 1.2.3  # build + frodo-linux-1.2.3.zip pronto para o extensions.gnome.org + frodo-logos.zip
npm run screenshots  # build + headless com dados de exemplo: regrava docs/ (inglês) e docs/pt-BR/ (precisa de GStreamer e python3-pil); só um idioma: npm run screenshots -- pt
```

## Release

- A versão sai dos commits: o `release-please.yml` (raiz) mantém aberto o PR `chore: release linux X.Y.Z` com a versão do
  `package.json` e o `CHANGELOG.md`. `fix:` sobe patch, `feat:` sobe minor, `!` ou `BREAKING CHANGE` sobe major. Só conta commit
  que toca `linux/` (o release-please não aceita caminho extra, então mudança só em `shared/` não gera versão).
- Lançar é fazer merge desse PR: cria a tag `linux-vX.Y.Z`, a release e anexa os dois zips do `tools/pack.sh`.
- O PR de release não roda o `ci-linux.yml` (PR aberto pelo `GITHUB_TOKEN` não dispara workflow); o job de release roda
  `npm run check` antes de empacotar e não anexa nada se falhar.
- Config em `release-please-config.json` e `.release-please-manifest.json` na raiz. A primeira versão é 1.0.0
  (`initial-version`), com o changelog contado a partir do `bootstrap-sha`. Esse SHA só existe na `master` se o branch que
  trouxe o release-please entrar com merge commit ou fast-forward, nunca squash ou rebase; confira o changelog do primeiro PR
  de release antes do merge.
- `CHANGELOG.md` é gerado pelo release-please e fica fora do Prettier (`.prettierignore`).
- O repositório precisa de Settings › Actions › General › "Allow GitHub Actions to create and approve pull requests" ligado.
- O `frodo-linux-X.Y.Z.zip` é o que vai para o extensions.gnome.org. As logos do Claude, Codex, Google e Spotify ficam fora dele
  (`../docs/adr/0010-logos-fora-do-pacote.md`): vão no `frodo-logos.zip`, que o `get.sh` e o `install.sh` põem em
  `~/.local/share/frodo/icons/`. Sem ele, `GENERIC_ICONS` (`shared/ui/icons.const.ts`) escolhe o substituto. Logo nova entra
  nos dois lugares e na lista do `tools/build.sh` e do `tools/pack.sh`.
- Código de outra extensão exige crédito no `CREDITS.md`, que vai no zip.

## Verificar no shell

**Smoke:** `npm run smoke` (`tools/smoke.sh`) a cada mudança de composição, ciclo de vida ou caminho. O log fica no caminho
que ele imprime.

**Headless à mão** (para olhar a UI ou depurar):

```shell
npm run build
TMP=$(mktemp -d) && mkdir -p $TMP/data/gnome-shell/extensions $TMP/Desktop && ln -s "$PWD/dist" $TMP/data/gnome-shell/extensions/frodo@matheusjurkovich.github.io
env HOME=$TMP XDG_DATA_HOME=$TMP/data XDG_CONFIG_HOME=$TMP/config XDG_CACHE_HOME=$TMP/cache GSETTINGS_BACKEND=memory \
  dbus-run-session -- sh -c 'gnome-shell --headless --wayland --no-x11 --virtual-monitor 1440x900 --mode=ubuntu > "$HOME/shell.log" 2>&1 & until gdbus introspect --session --dest org.gnome.Shell --object-path /org/gnome/Shell > /dev/null 2>&1; do sleep 0.5; done; gnome-extensions enable frodo@matheusjurkovich.github.io; sleep 5; LC_ALL=C gnome-extensions info frodo@matheusjurkovich.github.io | grep State; kill $!'
grep -iE 'JS ERROR|CRITICAL' $TMP/shell.log | grep -i frodo
```

Esperado: `State: ACTIVE` e nenhuma linha no `grep` final.

- O env isolado vai **antes** do `dbus-run-session`. Definido dentro dele, o dconf do usuário é sobrescrito (já apagou a lista
  de extensões ligadas). Compare `dconf dump /org/gnome/shell/` antes e depois.
- Use `--headless`, não `--devkit`: o devkit congela o relógio de quadros com a janela escondida (animação parada, clique
  virtual não chega).
- 1440x900 é o tamanho do artboard do design.
- Clique virtual: timestamp de `GLib.get_monotonic_time()`, press e release separados por ~80 ms; alternativa:
  `button.emit('clicked', 1)`.
- No headless, o menu de energia vem sem itens e tiles de Bluetooth e luz noturna podem faltar (sem gnome-session e gsd): é
  ambiente, não bug.

**Ao vivo:** `npm run devkit` abre o shell aninhado numa janela, isolado como o smoke (inclusive `FRODO_RUNTIME_DIR`, para não
sobrescrever o `alive` da sessão real e quebrar o aprovar pela ilha), e imprime o barramento D-Bus dele
(`env DBUS_SESSION_BUS_ADDRESS=<barramento> notify-send …`). Mantenha a janela visível, porque escondida ela congela as
animações. Ele usa o D-Bus de sistema real: clicar no tile de Wi-Fi ou Bluetooth liga ou desliga o de verdade.

**Imagens da doc:** `npm run screenshots` (`tools/screenshots/run.sh`) depois de mudança visível que apareça nas imagens do README.
Mesmo isolamento do smoke; a extensão `tools/screenshots/probe/` liga o `unsafe_mode` (para `Eval`, `Screenshot` e
`Screencast`) e só move o ponteiro virtual, nunca clica: abas e botões vão por `emit('clicked')`, achados pelo texto do catálogo
(`probe.t`). Cada idioma é uma rodada com o shell inteiro nele e os dados de exemplo de `tools/screenshots/samples/<idioma>.sh`. O `Screencast` para quando o
processo que o chamou sai, por isso a gravação passa pelo `record.js`, que segura a conexão. Confira as imagens antes do commit
(o tile de Wi-Fi tem o nome da rede trocado por "Home" ou "Casa"; outros dados reais, como dispositivos de som e processos, aparecem).

**Sessão real:** `./install.sh` e **saia da sessão logo em seguida**, sem desligar nem religar a extensão antes. O Wayland
guarda os módulos antigos em memória; religar com o schema novo quebra a extensão e pode esconder a barra do topo.

Código do shell para consulta: `gresource extract /usr/lib/gnome-shell/libshell-18.so /org/gnome/shell/<caminho>.js`. Tema:
`/usr/share/gnome-shell/theme/Yaru-dark/gnome-shell.css`.

## Commits e docs

- Conventional Commits em inglês, minúsculos (`fix: calendar goes back to the current month when the island closes`), verificados pelo
  commitlint (`@commitlint/config-conventional`) no hook `commit-msg` do husky. O assunto não começa com
  maiúscula, nem com nome próprio (`fix: atalho Super+Z …`, não `fix: Super+Z …`). Merge usa a mensagem padrão do git.
- Mudança grande começa por spec e plano em `docs/superpowers/` na raiz do repositório (`specs/` e `plans/`, prefixo de data).
- Mudou comportamento visível: atualize `README.md` e `README.pt-BR.md`. Mudou estrutura, script ou fonte de dados: atualize `CONTRIBUTING.md`. Nos
  dois casos, atualize este arquivo no mesmo commit, e os dois READMEs da raiz quando a mudança aparecer lá.
- O hook `commit-msg` do husky vale para o repositório inteiro e roda o commitlint instalado em `linux/`: rode `npm ci` aqui
  uma vez, mesmo que vá mexer só em outra pasta.
