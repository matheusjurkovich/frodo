# Contribuindo com o Frodo para Linux

[English](CONTRIBUTING.md)

Como compilar, testar e se achar no código da extensão. Para instalar e usar, veja o [`README.pt-BR.md`](README.pt-BR.md); regras de código, no [`CLAUDE.md`](CLAUDE.md), só em inglês.

Precisa de GNOME Shell 50 (Wayland), Node.js 20+, npm, `gjs` e `glib-compile-schemas`.

## Do código-fonte

```bash
cd linux
npm install
./install.sh
```

O `install.sh` compila para `dist/` e liga `dist/` em `~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io`. No Wayland, saia e entre na sessão para o GNOME carregar o código novo, depois:

```bash
gnome-extensions enable frodo@matheusjurkovich.github.io
```

## Scripts

| Comando                 | O que faz                                                                                                              |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `npm run build`         | `tools/build.sh`: compila `src/` para `dist/`, formata o JS, copia o resto e separa as logos em `.build/logos/`        |
| `npm run typecheck`     | `tsc` em modo strict no código e nos testes                                                                            |
| `npm run lint`          | ESLint (typescript-eslint strict + stylistic e fronteiras das camadas)                                                 |
| `npm run format`        | Prettier                                                                                                               |
| `npm test`              | Jasmine rodando no `gjs`, com todo `*.spec.ts` de `src/` e `tests/`                                                    |
| `npm run check`         | Tudo acima, menos o build, mais os testes de ferramenta: hook, `get.sh`, tokens do design, vidro, foco e pares de docs |
| `npm run smoke`         | Build e gnome-shell headless isolado: liga, troca de idioma com a ilha aberta e fechada, desliga e religa a extensão   |
| `npm run devkit`        | Build e gnome-shell aninhado numa janela para conferir ao vivo                                                         |
| `npm run screenshots`   | Build e gnome-shell headless com dados de exemplo; grava as imagens de `docs/` (inglês) e `docs/pt-BR/` (português)    |
| `npm run pack -- X.Y.Z` | Build, `frodo-linux-X.Y.Z.zip` (release e extensions.gnome.org) e `frodo-logos.zip` (só release)                       |

## Docs

As docs são em inglês, com uma versão em português ao lado, em `<nome>.pt-BR.md`: os três READMEs, este guia, `GLOSSARY.md`, `DESIGN.md`, `PRODUCT.md` e os ADRs de `docs/adr/`. Quem muda uma versão muda a outra no mesmo commit, e link entre docs leva à versão do mesmo idioma. O `tools/doc-pairs.test.js`, no `npm run check`, falha quando falta um par ou quando as duas versões têm quantidade diferente de títulos, blocos de código ou imagens. Os `CLAUDE.md`, `docs/agents/` e `shared/icons/README.md` ficam só em inglês; specs e planos, só em português.

## Traduções

Os textos da interface ficam em `src/shared/i18n/`, um arquivo por idioma: `en.ts` é a referência, e os outros têm as mesmas chaves. Para corrigir uma tradução, edite o arquivo do idioma e rode `npm run check`. Para um idioma novo, copie o `en.ts`, traduza e acrescente o código em `language.const.ts`, em `i18n.ts` e na chave `language` do schema. Por que não é gettext: [ADR-0011](../docs/adr/0011-own-translation-catalog.pt-BR.md).

Ninguém fluente em japonês, alemão, francês ou coreano revisou o `ja.ts`, o `de.ts`, o `fr.ts` e o `ko.ts`; correções são bem-vindas.

`catalogs.spec.ts` falha quando um texto está igual ao inglês. Se for igual mesmo (um nome próprio, por exemplo), ponha o caminho dele em `SAME_TEXT`.

## Enviar ao extensions.gnome.org

O `frodo-linux-X.Y.Z.zip` do `npm run pack` é o que se envia em [extensions.gnome.org/upload](https://extensions.gnome.org/upload/). Leva só o que roda, mais `LICENSE` e `CREDITS.md`. O `tools/pack.sh` recusa o que a [revisão](https://gjs.guide/extensions/review-guidelines/review-guidelines.html) recusaria: logo de terceiro, schema compilado, módulo só de tipos, linha com mais de 200 caracteres, falta de licença ou crédito, `disable()` sem o comentário do `unlock-dialog` e descrição que não declara a área de transferência.

Antes de enviar, rode no zip o [Shexli](https://pypi.org/project/shexli/), o analisador que o site indica:

```bash
python3 -m venv .build/shexli && .build/shexli/bin/pip install -U shexli && .build/shexli/bin/shexli frodo-linux-X.Y.Z.zip
```

Um achado é esperado: a área de transferência (só escrita, por clique, e declarada na descrição).

O que explicar ao revisor:

- **Hook em shell** (`hooks/claude-session.sh`): quem executa é o Claude Code, o Codex ou o Gemini CLI, a cada evento da sessão, não a extensão. O usuário instala e remove por botão.
- **Pasta de ícones do usuário** (`~/.local/share/frodo/icons/`): qualquer ícone posto ali troca o do pacote. As logos de marcas não vão no zip.
- **Spotify Soloist:** opcional e só baixado do servidor do Spotify por clique em Instalar ou Atualizar.
- **Rede:** cotas em `api.anthropic.com`, com a credencial que o Claude Code guarda neste computador (só leitura); GitHub, com o login do `gh` quando existe ou com o token que o usuário salvar; Spotify, depois de conectado; agendas das contas do GNOME; e capas de música. Sem telemetria.

## Imagens

As imagens dos READMEs daqui e da raiz saem de `npm run screenshots` (`tools/screenshots/run.sh`): em inglês em `docs/` e em português, com os mesmos nomes, em `docs/pt-BR/`. Para refazer só um idioma, `npm run screenshots -- en` ou `npm run screenshots -- pt`. Cada idioma é uma rodada, com os textos de exemplo em `tools/screenshots/samples/<idioma>.sh`. O script sobe um gnome-shell headless isolado e no idioma da imagem, como o smoke, com dados de exemplo: sessões do Claude Code pelo hook de verdade, cotas do Codex num rollout falso, pedidos do Gemini CLI num chat falso, eventos num calendário local, notificações por `notify-send`, um player MPRIS (`tools/screenshots/mpris.js`) e um servidor local que responde como o GitHub e como a API de cotas do Claude (`tools/screenshots/fake-api.py`, com tokens de mentira no ambiente isolado). O GitHub é apontado por `FRODO_GITHUB_GRAPHQL_URL`; as chamadas do Claude são desviadas pelo `probe`. Uma extensão auxiliar (`tools/screenshots/probe/`) libera o `Eval` do shell, desvia `api.anthropic.com` para o servidor local e `/proc/meminfo` para um arquivo de exemplo, e move um ponteiro virtual só para passar o mouse na pílula; abas e botões são achados pelo texto do catálogo do Frodo (`probe.t`) e acionados com `emit('clicked')`, sem clique de verdade, para não mexer no Wi-Fi ou Bluetooth reais. O nome da rede no tile de Wi-Fi vira "Home" ou "Casa".

O GIF é gravado pelo `org.gnome.Shell.Screencast`, convertido em quadros pelo GStreamer e montado pelo `tools/screenshots/gif.py` (Pillow). Precisa de `gst-launch-1.0` com o decodificador do MP4 e de `python3-pil`. O `docs/social.png` (1280×640) é a imagem de compartilhamento do repositório, enviada à mão em Settings › Social preview. Rode de novo quando a UI mudar e confira as imagens antes do commit. As abas Geral e Desempenho mostram apps e processos da sua máquina: se aparecer algo pessoal, descarte as duas com `git restore`.

## Como o hook funciona

A cada evento, `hooks/claude-session.sh` grava o último evento da sessão em `$XDG_RUNTIME_DIR/frodo/sessions/<session_id>.json`, junto com o pid do Claude (`$CLAUDE_PID`). A extensão acompanha essa pasta com `Gio.FileMonitor` e tira da lista a sessão que acabou (`SessionEnd`) ou cujo processo morreu. O Codex e o Gemini CLI usam o mesmo script, com `codex` ou `gemini` como argumento.

No `PermissionRequest`, o hook cria `$XDG_RUNTIME_DIR/frodo/pending/<session_id>.<pedido>.json` e espera a resposta em `decisions/` com o mesmo nome. O clique em Negar ou Permitir uma vez grava a decisão, e o hook a devolve ao assistente. Respondido no diálogo do próprio Claude Code, o hook percebe pelo próximo evento da sessão e sai.

O hook só espera se a extensão estiver ligada com "Permitir e negar pela pílula" ativo: ela grava o pid do shell em `$XDG_RUNTIME_DIR/frodo/alive` e apaga o arquivo quando a opção é desligada. O tempo de espera depende de `CLAUDE_CODE_ENTRYPOINT`: 590 s com `claude-desktop` e 15 s nos demais.

## Estrutura

Código agrupado por camada e domínio. Import só desce: `app → pill, tabs → features → settings → shared`.

```
src/
  extension.ts            enable/disable: ícones, createServices, barra do topo, ilhas e atalhos
  app/                    a ilha: services.ts (cria os serviços), island.ts (um monitor), island-manager.ts
                          (um por monitor), panel-content.ts, header.ts, tab-bar.ts, power-menu.ts,
                          top-bar-visibility.ts, localization.ts (idioma e formato de hora) e monitors.ts; island.ts compõe island-motion.ts (animação),
                          island-pointer.ts (hover e borda), island-placement.ts (posição), island-presence.ts
                          (pílula coberta e espiada) e island-surface.ts (vidro)
  pill/                   pílula: visão ociosa, visão de atividade, feed, prioridade, fila e falhas
  tabs/<aba>/             uma pasta por aba: general, calendar, workspaces, claude (aba IA), notifications, performance, mixer,
                          github, spotify, settings
  features/<domínio>/     regra pura e serviço de cada fonte de dados: claude, codex, gemini, github, media, meetings,
                          notifications, spotify, system, workspaces
  settings/               GSettings tipado, valores do schema, perfis do Claude, atalho e abas
  shared/                 textos da UI por idioma (i18n/), Emitter, Disposables, Timer, formatação, geometria, curva de mola, leitura de arquivo, nível,
                          contrato da ilha para as abas (island-handle.types.ts), lançador de terminal e shell-internals.ts
    ui/                   componentes St: botões, cards, layout, anel, barra de segmentos, ícones, empréstimo de ator,
                          movimento (motion.ts e motion-scale.ts, que segue o Movimento reduzido do GNOME), aviso de falha das abas
  types/                  declarações que faltam nos tipos @girs
  **/<módulo>.const.ts    constantes do módulo (NOME_EM_MAIÚSCULA), ao lado dele
  **/<módulo>.types.ts    tipos e interfaces do módulo, ao lado dele
tests/                    runner Jasmine (entry.js acha todo *.spec.ts), polyfills e fixtures
tools/build.sh            build de dist/ e das logos em .build/logos/
tools/pack.sh             zip da extensão e zip das logos, com as checagens do extensions.gnome.org
tools/smoke.sh            gnome-shell headless isolado: liga, troca de idioma com a ilha aberta e fechada, desliga e religa a extensão
tools/devkit.sh           gnome-shell aninhado numa janela, isolado, para conferir ao vivo
tools/doc-pairs.test.js   compara cada doc com a versão em português
tools/screenshots/        imagens da doc: run.sh (headless com dados de exemplo), probe, servidor falso, player MPRIS e GIF
docs/                     imagens geradas por npm run screenshots
../shared/hooks/          hook do Claude Code que grava o estado de cada sessão (o build copia para dist/hooks/)
../shared/icons/          ícones SVG simbólicos (créditos em ../shared/icons/README.md)
```

Fontes de dados em `src/features/`:

- Configurações (`src/settings/frodo-settings.ts`): GSettings tipado.
- RAM e bateria (`system/system-state-service.ts`, `system/memory-service.ts`, `system/battery-service.ts`): leitura de `/proc/meminfo` e UPower. A memória é lida a cada 30 s para o alerta de RAM alta e a cada 5 s só enquanto a pílula mostra RAM.
- Notificações (`notifications/notification-bridge-service.ts`): fila do shell, contagem e avisos para a pílula. Abrir uma notificação a ativa e traz o app dela para a frente, porque apps que tratam o clique sem token de ativação (Electron, Chrome) não ganham o foco sozinhos no Wayland.
- Programas em segundo plano (`system/background-apps-service.ts`): todo app lançado pelo GNOME roda num escopo `app-*` do systemd; o Frodo lê esses escopos (só com o card visível, a cada 5 s) e conta o app quando algum processo do escopo é o executável dele (caminho real, nome ou a mesma pasta do lançador) ou tem o nome dele, e só se o app aparece no menu de aplicativos (escopo com `.desktop` escondido, como o `com.google.Chrome`, cai no gêmeo visível com o mesmo executável). Restos que o app deixou no escopo (um `ssh-agent`, por exemplo) não contam. Também entram os ícones de bandeja (`org.kde.StatusNotifierWatcher`, para app aberto fora de escopo) e o portal `org.freedesktop.background.Monitor` (Flatpak). Fechar pede `quit` ao app e, se ele não tiver, manda SIGTERM aos processos dele (Flatpak sem processo achado: `flatpak kill`).
- Alertas de bateria (`system/battery-alert-service.ts`, regra em `system/battery.ts`).
- Claude (`claude/claude-service.ts`, `claude/claude-client.ts`, `claude/claude-profiles-service.ts`): uso e limites por perfil. Só lê o token de `.credentials.json`; quem renova é o próprio Claude Code. Com o token vencido, os últimos números ficam na tela com "Uso desatualizado. Abra o Claude Code para atualizar." até o Claude Code ser usado de novo.
- Transcrições do Claude (`claude/claude-transcripts-service.ts`): índice persistente em `$XDG_CACHE_HOME/frodo/claude-index.json`, lido em pedaços e só nos bytes novos.
- Sessões de IA (`claude/claude-sessions-service.ts`): estado vindo do hook (Claude Code, Codex e Gemini CLI, cada uma com o seu `provider`), acompanhado com `Gio.FileMonitor`; também instala os hooks do Codex e do Gemini.
- Codex (`codex/codex-service.ts`): cotas pela cauda do rollout mais novo e consumo dos últimos 30 dias.
- Gemini CLI (`gemini/gemini-service.ts`): pedidos do dia (cota estimada) e consumo dos últimos 30 dias.
- Mídia (`media/media-service.ts`): MPRIS com proxies próprios.
- Áreas de trabalho (`workspaces/workspaces-service.ts`), gravação de tela (`system/recording-service.ts`), volume (`system/volume-service.ts`) e reuniões (`meetings/meetings-service.ts`, com o link do Meet por `meetings/meet-link-client.ts`).
- Mixer (`system/mixer-service.ts`): streams de cada app, saída, microfone e apps gravando pelo `Gvc.MixerControl` do shell, só por sinais.
- Spotify (`spotify/spotify-service.ts`, `spotify/spotify-client.ts`): Web API pelo `Soup`, login PKCE com `Soup.Server` só durante o login e token de renovação pelo `libsecret`. Player do frodo (`spotify/soloist-service.ts`, `spotify/soloist-client.ts`): instala, liga e desliga o Spotify Soloist por `Gio.Subprocess` e lê o log dele para pareamento e ociosidade. Com o frodo tocando, pausar, retomar, pular, volume, aleatório e repetir vão pelo websocket local do Soloist (`--ws 127.0.0.1:0`), sem passar pelo servidor do Spotify.
- Desempenho (`system/performance-service.ts`): CPU, memória, disco e processos por `/proc`, GPU pelo `fdinfo` do DRM (Intel e AMD; NVIDIA proprietária não expõe), a cada 2 s só com a aba aberta.

Regras da arquitetura:

- Import só desce: `app → pill, tabs → features → settings → shared` (ESLint).
- Em `features/`, só `*-service.ts` e `*-client.ts` falam com o GNOME; o resto é regra pura, coberta por testes (ESLint).
- Feature não importa feature; aba não importa aba (ESLint). As abas falam com a ilha pelo `IslandHandle`.
- Spec ao lado do arquivo que testa (`<nome>.spec.ts`), descoberto sozinho pelo `npm test`.
- Serviço não conhece a UI; a UI assina eventos tipados (`Emitter`).
- Todo `connect`, timer e patch feito no `enable()` é desfeito no `disable()` através de `Disposables` (`npm run smoke` religa a extensão).
- Acesso a internals privados do shell fica isolado em `src/shared/shell-internals.ts`.
- Controles do sistema reaproveitam o Quick Settings nativo do GNOME (emprestado enquanto a ilha está aberta), em vez de reimplementá-los.
- Cor só existe no `stylesheet.css`. O código TypeScript não guarda cor; o desenho em Cairo lê a cor do tema (`get_theme_node()`).
- O destaque (tile ligado, dia selecionado, botão primário, contador de janelas do app, anel da área ativa) vem do accent do sistema (`-st-accent-color`), então trocar o accent do GNOME muda a ilha na hora. Só as cores de marca e de estado (Claude, modelos, ok, aviso e perigo) são fixas.
- Card ou página que lê disco ou D-Bus periodicamente só roda enquanto está visível (`whileMapped`).
