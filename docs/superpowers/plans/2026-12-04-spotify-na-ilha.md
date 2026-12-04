# Spotify na ilha — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** aba Spotify na ilha para pesquisar, escolher playlist e controlar o player, com login OAuth PKCE e Configurações ›
Spotify.

**Architecture:** domínio novo `src/features/spotify/`: regra pura (`spotify.ts`, `spotify-auth.ts`), cliente
(`spotify-client.ts`: `Soup` para a API e o servidor do login, `libsecret` para o refresh token) e serviço
(`spotify-service.ts`: estado, token, player). A UI assina o serviço: aba `src/tabs/spotify/` (que também recebe o
`MediaService` para o estado local) e seção `src/tabs/settings/spotify-section.ts`.

**Tech Stack:** TypeScript, GJS, GNOME Shell 50, St, `gi://Soup?version=3.0`, `gi://Secret`, Jasmine no `gjs`.

**Spec:** `docs/superpowers/specs/2026-12-04-spotify-na-ilha-design.md` (leia antes de cada tarefa).

## Global Constraints

- Tudo em `linux/`; comandos rodam dentro de `linux/`. Regras do `linux/CLAUDE.md` valem em toda tarefa.
- Import só desce: `app → pill, tabs → features → settings → shared`; feature não importa feature; aba não importa aba.
- `gi://` só em `*-service.ts` e `*-client.ts` dentro de `features/`; o resto de `features/spotify` tem spec.
- Constante em `<módulo>.const.ts`, tipo em `<módulo>.types.ts`. Sem comentário em código, teste, CSS ou XML.
- Cor só no `stylesheet.css`, com tokens do `DESIGN.md`. Texto de UI em pt-BR, igual ao da spec.
- Token nunca no GSettings, em arquivo do Frodo ou em log. Refresh token: schema `io.github.matheusjurkovich.frodo.Spotify`,
  atributo `kind: 'refresh'`.
- Redirect URI `http://127.0.0.1:43117/callback`; servidor só durante o login, só em `127.0.0.1`.
- Commits em Conventional Commits pt-BR minúsculos.
- Verificação final de cada tarefa: `npm run check` passa.

## Review Focus

1. `state` diferente no callback: recusa, não troca código (teste na Tarefa 3).
2. 401 com refresh válido: renova uma vez e repete o pedido; 401 de novo vira `signed-out` sem laço (Tarefa 4).
3. Refresh token novo na resposta do refresh substitui o antigo no chaveiro (Tarefa 4).
4. Pesquisa digitada rápido: só a resposta da última vale (Tarefa 4).
5. `429` respeita `Retry-After` e não dispara outra chamada antes (Tarefa 4).
6. Login abandonado: servidor fecha em 5 min, no Cancelar e no `disable()` da extensão; `npm run smoke` religa sem porta presa
   (Tarefas 3 e 7).
7. Nenhuma chamada à Web API com a ilha fechada (Tarefa 6).
8. Nenhum `spotifyd` sobra depois do `disable()`, do Remover ou da ociosidade; nada liga sem clique (Tarefa 4b).

---

### Task 1: Chave e aba no GSettings

**Files:** `schemas/org.gnome.shell.extensions.frodo.gschema.xml`, `src/settings/schema-values.const.ts`,
`src/settings/tabs.const.ts`, `src/settings/frodo-settings.ts`, specs ao lado (`frodo-settings.spec.ts`, `tabs.spec.ts`).

- [ ] **Step 1: Testes falhando:** `spotifyClientId` padrão `''`; `TAB_IDS` termina em `'spotify'`; `visibleTabs([])` inclui
      `spotify`; `orderedTabs` de uma ordem antiga sem `spotify` a põe no fim.
- [ ] **Step 2:** chave `spotify-client-id` (`s`, `''`), `'spotify'` em `TAB_IDS`, rótulo `Spotify` em `TAB_LABELS`,
      `tab-order` padrão com `spotify` depois de `general`, accessor `spotifyClientId`.
- [ ] **Step 3:** `npm test` passa. Commit `feat: chave do client id e aba do spotify nas configurações`.

### Task 2: Regra pura da API

**Files:** criar `src/features/spotify/spotify.ts`, `spotify.const.ts`, `spotify.types.ts`, `spotify.spec.ts`.

**Interfaces (produz):** tipos `SpotifyTrack`, `SpotifyPlaylist`, `SpotifyAlbum`, `SpotifyArtist`, `SpotifyDevice`,
`PlayerState`, `SearchResults`, `SpotifyError` (`kind`: `unauthorized` | `premium` | `not-allowed` | `no-device` |
`rate-limited` | `offline` | `other`, `retryAfterSeconds?`); funções `searchUrl(query, offset)`, `parseSearch(json)`,
`parsePlaylists(json)`, `parsePlaylistItems(json)` (aceita `items.items.item`), `parsePlayer(json)`, `parseDevices(json)`,
`classifyError(status, body, headers)`, `pickImage(images, minWidth)`, `playBody(target)`.

- [ ] **Step 1: Specs** com fixtures JSON curtas: campos nulos (imagem ausente, artista sem nome, playlist sem `items`),
      `limit` nunca acima de 10, os erros da tabela da spec.
- [ ] **Step 2:** implementar até passar. Commit `feat: regra pura das respostas do spotify`.

### Task 3: PKCE e servidor do login

**Files:** criar `src/features/spotify/spotify-auth.ts` (+ `.const`, `.types`, `.spec`); `spotify-client.ts` (servidor).
Mover o `settle` do `github-client.ts` para `src/shared/` se for reaproveitado.

- [ ] **Step 1: Specs puras:** `codeChallenge(verifier)` bate com o vetor de teste do RFC 7636 (apêndice B);
      `authorizeUrl(...)` tem todos os parâmetros codificados; `parseCallback(query, expectedState)` recusa `state` errado e
      devolve `error=access_denied` como cancelado.
- [ ] **Step 2:** cliente: `listenForCallback(port, cancellable)` com `Soup.Server` em `127.0.0.1`, uma resposta só, fecha em
      5 min ou no cancelamento; `exchangeCode(...)` e `refresh(...)` (`x-www-form-urlencoded`); chaveiro
      (`storeRefresh`, `lookupRefresh`, `clearRefresh`).
- [ ] **Step 3:** `npm test` passa. Commit `feat: login do spotify com pkce`.

### Task 4: Serviço do Spotify

**Files:** criar `src/features/spotify/spotify-service.ts` (+ `.types`, `.const`, `.spec`); `src/app/services.ts` e
`services.types.ts` (campo `spotify`).

**Interfaces (produz):** `SpotifyService extends Emitter<{changed: []}>` com `status`, `account`, `player`, `devices`,
`connect()`, `cancelConnect()`, `disconnect()`, `search(query, offset)`, `playlists()`, `playlistItems(id)`,
`play(target, deviceId?)`, `pause()`, `next()`, `previous()`, `setShuffle()`, `setRepeat()`, `setVolume()`,
`transfer(deviceId)`, `setWatching(boolean)` (poll de 5 s só quando `true`), `destroy()`.

- [ ] **Step 1: Specs com cliente e chaveiro falsos** cobrindo os itens 2 a 5 do Review Focus, troca de Client ID (vira
      `signed-out`), `invalid_grant` (apaga o refresh) e `setWatching(false)` (nenhuma chamada).
- [ ] **Step 2:** implementar; `#destroyed` descarta respostas tardias; um `Gio.Cancellable` por pesquisa.
- [ ] **Step 3:** sem dispositivo, conforme `spotify-player`: com `spotifyd` e player pronto, pedir ao `SpotifydService`
      (Task 4b) para ligar; senão abrir o app oficial (`spotify.desktop`, depois `com.spotify.Client.desktop`).
- [ ] **Step 4:** `npm run check` passa. Commit `feat: serviço do spotify`.

### Task 4b: Player do frodo (spotifyd)

**Files:** criar `src/features/spotify/spotifyd.ts` (+ `.const` com versão, assets e hashes; `.types`; `.spec`) e
`spotifyd-service.ts` (+ `.spec`); chaves `spotify-player` (`app` | `spotifyd`, padrão `app`) e `spotifyd-idle-minutes` no schema e em `frodo-settings.ts`; `install.sh`, `get.sh` e
`tools/get.test.sh`; regra nova no `linux/CLAUDE.md` (exceção do processo residente).

- [ ] **Step 1: Specs puras:** argumentos do `spotifyd` (spec, seção 5); asset por `uname -m`; validação do `.sha512`; quando
      desligar por ociosidade; limite de duas saídas por minuto.
- [ ] **Step 2:** serviço com `Gio.Subprocess` falso nos testes: `status` (`missing` | `signed-out` | `ready` | `starting` |
      `running` | `crashed`), `install()`, `authenticate()`, `start()`, `stop()`, `remove()`, `destroy()` (SIGTERM e SIGKILL
      em 3 s). Teste: `destroy()` sempre encerra o filho.
- [ ] **Step 3:** `install.sh`/`get.sh` baixam e conferem; `get.test.sh` cobre hash errado (não instala) e arquitetura sem asset
      (segue sem player).
- [ ] **Step 4:** `npm run check`; `npm run smoke` com o player ligado não deixa processo `spotifyd` depois do desligar.
      Commit `feat: player do frodo com spotifyd`.

### Task 5: Configurações › Spotify

**Files:** criar `src/tabs/settings/spotify-section.ts` (+ `.const`, `.types`); `settings-page.const.ts` e
`settings-page.types.ts` (seção `spotify` depois de `github`); `stylesheet.css` se precisar.

- [ ] **Step 0:** grupo "Tocar neste computador" (spec, seção 5): segmentado App do Spotify / Player do frodo e, com o player,
      estado, Instalar, Entrar no player, Remover e o tempo para desligar.
- [ ] **Step 1:** grupos "App do Spotify" (passo a passo, botão do painel, endereço com Copiar por `St.Clipboard`, campo
      Client ID com validação de 32 hex) e "Conta" (estado e Conectar/Desconectar/Cancelar).
- [ ] **Step 2:** conferir no headless (`linux/CLAUDE.md` › Verificar no shell), sem `JS ERROR`.
- [ ] **Step 3:** commit `feat: configurações do spotify`.

### Task 6: Aba Spotify

**Files:** criar `src/tabs/spotify/spotify-page.ts` e componentes (`search-results.ts`, `playlist-list.ts`,
`now-playing-card.ts`, `device-picker.ts`, com `.const`/`.types`); `src/app/tab-pages.ts` e `tab-pages.types.ts`;
`stylesheet.css` (com versão `.frodo-surface-glass` para fundo opaco novo); cache de capas no cliente.

- [ ] **Step 1:** estados sem dados (spec, seção 3).
- [ ] **Step 2:** pesquisa com espera de 400 ms, segmentado, resultados e "Mais resultados".
- [ ] **Step 3:** "Suas playlists" com expandir faixas quando houver.
- [ ] **Step 4:** "Tocando agora": estado do `MediaService` quando o player local é o Spotify, senão do serviço; controles
      pelo MPRIS quando local, pela Web API no resto. Decidir aqui entre extrair o card de mídia para `shared/ui/` ou card
      próprio.
- [ ] **Step 5:** "Tocando em" com `islandMenu`; linha da conta com engrenagem.
- [ ] **Step 6:** `setWatching` ligado só com a página à vista (`whileMapped`).
- [ ] **Step 7:** headless sem `JS ERROR`; commit `feat: aba do spotify com pesquisa, playlists e player`.

### Task 7: Docs e verificação final

- [ ] **Step 1:** `linux/README.md` (aba nova e como criar o app do Spotify), `linux/CLAUDE.md` (layout e lista de abas),
      `README.md` da raiz se citar as abas.
- [ ] **Step 2:** `npm run smoke` (liga, desliga, religa; sem porta presa) e `npm run screenshots` se a aba aparecer nas imagens.
- [ ] **Step 3:** teste manual na sessão real com Premium: conectar, pesquisar, tocar música, tocar playlist, trocar
      dispositivo, desconectar.
- [ ] **Step 4:** commit `docs: aba do spotify no readme e no guia`.
