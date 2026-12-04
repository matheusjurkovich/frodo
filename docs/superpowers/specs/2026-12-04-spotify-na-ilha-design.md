# Spotify na ilha (Linux) — design

Data: 2026-12-04. Só Linux (`linux/`); o macOS não acompanha nesta rodada.

Design visual: canvas "Dynamic Island Ubuntu", https://claude.ai/artifact/Qaxnc6pbjZPvZFU6ndEDK4, seção 8 (artboards `Spotify`,
`SpotifyBusca`, `SpotifyDispositivos`, `SpotifySemDispositivo`, `SpotifyDesconectado`, `SpotifyConectando`, `SpotifyLigando`, `ConfigSpotify`, `ConfigSpotifyPlayer`,
`ConfigSpotifySemApp`; a marcação está em `project/Main.dc.html`). Onde este documento e o desenho divergem, vale o desenho.
Sem login, a coluna lateral continua com "Tocando agora" pelo MPRIS; só a coluna principal vira o estado vazio.

## Por quê

O dono ouve Spotify o dia todo e hoje a ilha só mostra a faixa e play/pause/anterior/próxima no card de mídia da aba Geral
(MPRIS). Para trocar de música ou de playlist ele precisa abrir o Spotify. A aba Spotify deixa pesquisar, escolher playlist e
controlar o player sem sair da ilha.

## Escopo

| Item                    | Tipo | Resumo                                                                                        |
| ----------------------- | ---- | --------------------------------------------------------------------------------------------- |
| Login no Spotify        | feat | OAuth com PKCE pelo navegador, Client ID do próprio dono, refresh token no chaveiro           |
| Serviço do Spotify      | feat | Web API pelo `Soup`: pesquisa, playlists, iniciar reprodução, dispositivos, aleatório/repetir |
| Aba Spotify             | feat | Pesquisa, resultados, suas playlists, tocando agora e dispositivo                             |
| Configurações › Spotify | feat | Client ID, endereço de retorno para copiar, conectar e desconectar                            |

Não-objetivos: macOS; criar, editar ou seguir playlist; curtir música; fila (ver e reordenar); letras; podcasts e
audiolivros; mostrar a lista de faixas de playlist de outra pessoa (a API não entrega desde fevereiro de 2026); mais de uma
conta; distribuir um Client ID do Frodo.

Anti-objetivos: spotifyd ligado sem ação do usuário ou sobrevivendo ao `disable()`; guardar refresh token ou access token no GSettings, em arquivo do Frodo ou em log; servidor HTTP aberto fora
do login; poll da Web API com a ilha fechada; reimplementar o que o MPRIS já faz bem (faixa, capa, play/pause, anterior,
próxima do player local).

## Restrições da Web API (fevereiro de 2026)

Fonte: https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide

- App em modo de desenvolvimento: o dono precisa de Premium (o dono tem), até 5 usuários por app. Por isso cada pessoa cria o
  próprio app no painel de desenvolvedor e cola o Client ID; o Frodo não embute um.
- `GET /search`: no máximo 10 itens por tipo (`limit` ≤ 10), paginar com `offset`.
- `GET /me/playlists` continua. `GET /playlists/{id}/items` (antes `/tracks`) só para playlist que o usuário criou ou em que
  colabora; nas outras vem só metadado. Tocar a playlist inteira (`context_uri`) funciona para todas.
- `GET /me` perdeu `country`, `email`, `product` e outros: não dá para checar Premium pela API; tratar
  `403 PREMIUM_REQUIRED` no player.
- Cota contada por conta de desenvolvedor; estouro devolve `429` com `reason: QUOTA_EXCEEDED`.
- Redirect URI: só `https` ou loopback literal (`http://127.0.0.1:<porta>`); `localhost` é recusado.

## Abordagens consideradas

| Abordagem                                                                 | Prós                                                                       | Contras                                                                                 |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| **A. Web API para buscar e tocar, MPRIS para o estado local** (escolhida) | Pesquisa e playlists; tocar em qualquer dispositivo; estado local sem rede | Login e Client ID próprio; cota do modo dev                                             |
| B. Web API para buscar, `OpenUri` do MPRIS para tocar                     | Tocar sem rede                                                             | `OpenUri` do Spotify no Linux é instável (relatos de abrir sem tocar); só no computador |
| C. Só MPRIS (player grande, sem pesquisa)                                 | Sem login                                                                  | Não pesquisa nem lista playlists, que é o que o dono pediu                              |

O dono escolheu Web API com Premium (A). `OpenUri` fica como alternativa de quem constrói, se o `PUT /me/player/play`
der problema com o cliente local.

## 1. Login

Domínio novo `src/features/spotify/`, sem importar outra feature.

- Chave `spotify-client-id` (`s`, padrão `''`). O Client ID não é segredo; pode ir para o GSettings.
- Redirect URI fixo `http://127.0.0.1:43117/callback` (porta em `spotify-client.const.ts`). As configurações mostram o
  endereço com botão Copiar, porque o dono precisa cadastrá-lo no app do Spotify.
- Conectar (só por clique do usuário): gera `code_verifier` (64 bytes aleatórios em base64url) e `code_challenge` (SHA-256,
  base64url, `GLib.Checksum`), `state` aleatório; sobe um `Soup.Server` em `127.0.0.1:43117` e abre no navegador
  `https://accounts.spotify.com/authorize?response_type=code&client_id=…&scope=…&redirect_uri=…&code_challenge_method=S256&code_challenge=…&state=…`
  (`Gio.AppInfo.launch_default_for_uri`).
- O servidor aceita um só `GET /callback`: confere `state`, responde uma página curta em pt-BR ("Pode fechar esta aba e
  voltar à ilha.") e para. Para também em 5 min sem resposta, no Cancelar e no `destroy()`. Porta ocupada: estado de erro
  "A porta 43117 está ocupada".
- Troca o `code` em `POST https://accounts.spotify.com/api/token` (`grant_type=authorization_code`, `code_verifier`,
  `client_id`, `redirect_uri`, `application/x-www-form-urlencoded`).
- Escopos: `user-read-playback-state user-modify-playback-state user-read-currently-playing playlist-read-private
playlist-read-collaborative`.
- Refresh token no chaveiro: `Secret.password_store`, schema `io.github.matheusjurkovich.frodo.Spotify`, atributo
  `kind: 'refresh'`. Access token só em memória, renovado com `grant_type=refresh_token` quando falta menos de 60 s ou quando
  a API devolve 401. O Spotify pode devolver refresh token novo; se vier, substitui o do chaveiro.
- Refresh recusado (`invalid_grant`) ou Client ID trocado: apaga o refresh token, estado `signed-out`.
- Desconectar apaga o refresh token e limpa o estado.

Estados do serviço: `no-client-id`, `signed-out`, `connecting`, `ready`, `error` (com mensagem).

## 2. Serviço do Spotify

`spotify-client.ts` (`gi://Soup`, `gi://Secret`, servidor do login) e `spotify-service.ts` (estado, eventos), como no
GitHub. Endpoint `https://api.spotify.com/v1`, `Authorization: Bearer <access>`. Parse de resposta, montagem de URL e
classificação de erro são regra pura (`spotify.ts`) com spec.

Chamadas:

| Ação                      | Requisição                                                                          |
| ------------------------- | ----------------------------------------------------------------------------------- |
| Conta                     | `GET /me` → `display_name`, `id`                                                    |
| Pesquisar                 | `GET /search?q=…&type=track,playlist,album,artist&limit=10&offset=…`                |
| Suas playlists            | `GET /me/playlists?limit=50` (paginar até 200)                                      |
| Faixas da playlist        | `GET /playlists/{id}/items?limit=50` (só as do dono ou colaborativas)               |
| Estado do player          | `GET /me/player`                                                                    |
| Dispositivos              | `GET /me/player/devices`                                                            |
| Tocar                     | `PUT /me/player/play?device_id=…` com `{uris: [...]}` ou `{context_uri, offset}`    |
| Pausar, próxima, anterior | `PUT /me/player/pause`, `POST /me/player/next`, `POST /me/player/previous`          |
| Aleatório, repetir        | `PUT /me/player/shuffle?state=…`, `PUT /me/player/repeat?state=off\|context\|track` |
| Volume                    | `PUT /me/player/volume?volume_percent=…`                                            |
| Trocar dispositivo        | `PUT /me/player` com `{device_ids: [id], play: true}`                               |

Quando o player ativo é o Spotify deste computador (`org.mpris.MediaPlayer2.spotify` no MPRIS), faixa, capa, posição e
play/pause/anterior/próxima vêm do `MediaService` que já existe, sem rede. A Web API entra para tocar algo escolhido,
aleatório, repetir, volume e dispositivo, e para o estado quando o som está em outro dispositivo.

Poll de `GET /me/player`: só com a aba Spotify à vista (`whileMapped`), a cada 5 s, e só quando o player local não é o
ativo. Com a ilha fechada não há nenhuma chamada.

Tocar sem dispositivo ativo (`404 NO_ACTIVE_DEVICE` ou lista vazia) segue a chave `spotify-player` (`s`: `app` | `spotifyd`,
padrão `app`), escolhida em Configurações › Spotify:

- `app`: abre o app oficial (`spotify.desktop`, depois `com.spotify.Client.desktop`).
- `spotifyd`: liga o player do frodo (seção 5). Sem o player instalado ou sem login nele, cai no `app`.

Depois, espera o dispositivo deste computador aparecer em `/me/player/devices` (até 10 s, a cada 1 s) e repete o pedido com o
`device_id` dele. Nada apareceu: "Não deu para ligar o player. Abra o Spotify aqui ou no celular e tente de novo."

Erros, regra pura:

| Resposta                      | Estado / texto                                                    |
| ----------------------------- | ----------------------------------------------------------------- |
| 401 depois de renovar         | `signed-out`                                                      |
| 403 `PREMIUM_REQUIRED`        | "O Spotify só deixa controlar o player com Premium."              |
| 403 com o usuário fora do app | "Esta conta não está na lista de usuários do seu app do Spotify." |
| 404 `NO_ACTIVE_DEVICE`        | fluxo acima                                                       |
| 429 (`QUOTA_EXCEEDED` ou não) | respeita `Retry-After`; "Muitas chamadas ao Spotify, aguarde."    |
| Rede fora, 5xx                | mantém os dados, "Sem conexão com o Spotify"                      |

O serviço emite `changed`. Pesquisa e listas são pedidas pela aba e devolvidas por promessa; a última pesquisa vale (um
`Gio.Cancellable` por pesquisa, a anterior é cancelada).

## 3. Aba Spotify

`src/tabs/spotify/`, `TabId` novo `spotify`, rótulo "Spotify", ícone `music` (já existe; o logo do Spotify fica de fora por
causa das regras de marca). Entra no fim de `TAB_IDS`; no `tab-order` padrão depois de `general`. Quem já tem `tab-order`
gravado recebe a aba no fim, visível.

Coluna principal:

- Campo de pesquisa (`St.Entry`, dica "Pesquisar músicas, artistas, álbuns e playlists"), com espera de 400 ms depois da
  última tecla e mínimo de 2 caracteres. Enter pesquisa na hora.
- Segmentado com contagem: Músicas, Artistas, Álbuns, Playlists.
- Lista de resultados: capa pequena, título, subtítulo (artistas · álbum, ou dono da playlist), duração nas músicas. Clicar
  toca: música → `{uris: [uri]}`; álbum ou playlist → `{context_uri}`; artista → `{context_uri}` do artista. Botão "Mais
  resultados" pagina com `offset` de 10 em 10.
- Sem pesquisa, a coluna mostra "Suas playlists": capa, nome, número de faixas. Clicar toca a playlist; o botão de
  expandir mostra as faixas quando a API entrega (do dono ou colaborativa), e clicar numa faixa toca a playlist a partir dela
  (`offset: {uri}`).

Coluna lateral:

- "Tocando agora": capa, título, artista, barra de progresso, anterior, play/pause, próxima, aleatório, repetir (três
  estados) e volume. O card de mídia da aba Geral não pode ser importado (aba não importa aba): quem constrói extrai o que
  for comum para `src/shared/ui/` recebendo uma interface, ou monta um card próprio.
- "Tocando em": dispositivo atual e lista de dispositivos ao clicar (`islandMenu`); escolher transfere a reprodução.
- Linha da conta: nome do usuário e engrenagem que abre Configurações › Spotify.

Estados sem dados: `no-client-id` e `signed-out` ("Conecte o Spotify para pesquisar e tocar", botão que abre Configurações ›
Spotify); `connecting` ("Termine o login no navegador", botão Cancelar); erro com o texto da tabela.

Capas: baixar a menor imagem (`images` com a menor largura ≥ 64) para `GLib.get_user_cache_dir()/frodo/spotify/` pelo
`Soup`, com nome pelo hash da URL, e mostrar com `St.Bin` + `background-image` como o card de mídia faz. Cache limitado
(apagar as mais antigas acima de 200 arquivos).

## 4. Configurações › Spotify

Seção nova `src/tabs/settings/spotify-section.ts`, depois de GitHub:

- **App do Spotify**: passo a passo curto ("Crie um app em developer.spotify.com/dashboard, marque Web API, cadastre o
  endereço abaixo e cole o Client ID"), botão que abre o painel, o endereço de retorno com Copiar e o campo "Client ID" com
  Salvar (32 caracteres hexadecimais; outro formato não entra).
- **Conta**: "Não conectado" / "Conectado como <nome>" / erro; botão Conectar ou Desconectar.

## 5. Player do frodo (spotifyd)

Decisão do dono (2026-12-04): tocar com o Spotify fechado pelo [spotifyd](https://github.com/Spotifyd/spotifyd), um cliente
Spotify Connect sem janela (librespot, não oficial, exige Premium). O frodo instala e liga o spotifyd; ele aparece na API como
mais um dispositivo, e o MPRIS dele alimenta o "Tocando agora" local.

Exceção à regra "sem processo residente" do `linux/CLAUDE.md`, que passa a citar o spotifyd: ele só liga por ação do
usuário (tocar algo), é filho da extensão (`Gio.Subprocess`) e sempre termina sozinho (abaixo).

### Instalação

- O binário nunca vai no zip (regra do extensions.gnome.org: pacote sem executável).
- Versão fixa em `spotifyd.const.ts` (hoje `v0.4.2`), asset `spotifyd-linux-<arch>-full.tar.gz` da release no GitHub
  (`x86_64` e `aarch64`; outra arquitetura: "Sem player pronto para este processador"). Conferir que o asset `x86_64` existe
  antes de fixar o nome. Atualizar a versão é um PR que troca a constante.
- Destino: `~/.local/share/frodo/bin/spotifyd`. Antes de baixar, procura `spotifyd` no `PATH` (pacote da distro) e usa esse.
- Quem instala: `linux/install.sh` e `linux/get.sh` (baixam, conferem o `.sha512` e extraem; falha não impede o resto da
  instalação) e o botão "Instalar o player" em Configurações › Spotify, para quem instalou pelo extensions.gnome.org. O botão
  baixa pelo `Soup`, confere o SHA-512 com `GLib.Checksum` e extrai com `tar` (processo curto, ação do usuário). Hash
  diferente: apaga o download e mostra "O download não bateu com a assinatura da release".
- "Remover o player" apaga o binário e o cache de login.

### Login do player

O spotifyd não usa o token da Web API: tem login próprio, uma vez. "Entrar no player" roda
`spotifyd authenticate --cache-path ~/.cache/frodo/spotifyd` (processo curto, ação do usuário), que abre o navegador; pronto
quando `~/.cache/frodo/spotifyd/oauth/credentials.json` existe. O arquivo é do spotifyd; o frodo só checa se existe.

### Ligar e desligar

- Liga quando o usuário toca algo e não há dispositivo ativo (seção 2), ou escolhe "Este computador (frodo)" em "Tocando em".
  Nunca liga sozinho com a sessão.
- Comando: `spotifyd --no-daemon --cache-path ~/.cache/frodo/spotifyd --device-name "frodo" --device-type computer
--disable-discovery --use-mpris --backend pulseaudio --initial-volume 70` (a regra que monta os argumentos é pura e tem spec).
- Desliga (SIGTERM, SIGKILL depois de 3 s): no `disable()` da extensão (bloquear a tela não desliga: a extensão segue no
  `unlock-dialog` e a música continua), em Desconectar, em Remover, e depois de `spotifyd-idle-minutes` (`i`, 5, 15,
  30, 60; padrão 15) sem tocar (pausado ou parado, contado pelo MPRIS dele).
- Saiu sozinho (crash): estado "O player parou"; o próximo play liga de novo. Sem religar em laço: duas saídas em 1 min
  viram erro com as últimas linhas do stderr (guardadas em memória, até 20).
- `Gio.SubprocessFlags.STDOUT_SILENCE | STDERR_PIPE`; nada em arquivo de log.

### Na UI

- "Tocando em" lista o computador como "Este computador (frodo)" com `spotifyd` (mesmo desligado) e "Este computador" com
  `app`, com o subtítulo "liga ao tocar" ou "abre ao tocar".
- Enquanto liga: "Ligando o player…" no "Tocando agora".
- Configurações › Spotify ganha o grupo "Tocar neste computador", entre Conta e App do Spotify: segmentado "Tocar com" (App
  do Spotify / Player do frodo, `spotify-player`) com uma dica de cada. Com Player do frodo: linha de estado (Não instalado /
  Baixando e conferindo a assinatura… com barra / Instalado, falta entrar / Pronto · v0.4.2) e um botão por estado
  (Instalar, Entrar no player, Remover com confirmação), "Desligar o player sem uso depois de" (`spotifyd-idle-minutes`) e o
  aviso "programa não oficial, toca com o app fechado, exige Premium".

### Riscos

- O spotifyd é não oficial: o Spotify pode quebrá-lo numa mudança de protocolo. Nesse caso o frodo cai no app oficial (seção 2) e a versão fixa é atualizada.
- O extensions.gnome.org desencoraja binário externo; a revisão pode pedir para tirar o botão de instalar. Plano B: deixar
  só o `install.sh`/`get.sh` e um texto com o comando.

## Restrições

- Regras do `linux/CLAUDE.md`: camadas, serviço sem UI, `Disposables`, cor só no CSS, texto em pt-BR, sem comentário, sem
  dependência npm, `.const.ts` e `.types.ts`.
- `gi://Soup` e `gi://Secret` só no `spotify-client.ts`/`spotify-service.ts`.
- O `Soup.Server` existe só durante o login e escuta só em `127.0.0.1`.
- PKCE, parse das respostas, classificação de erro, montagem de URL e escolha da imagem são regra pura com spec.
- Serviço testado com transporte, chaveiro e servidor falsos; nada de rede ou chaveiro real nos testes.
- O `settle` do `github-client.ts` vira helper em `src/shared/` se o Spotify precisar dele (feature não importa feature).

## Deixado para quem constrói

Nomes de arquivo e de classe; divisão entre cliente e serviço; se o card "Tocando agora" sai de `shared/ui/` ou é próprio;
ordem dos commits; textos de erro além dos citados; tamanho exato das capas; se vale cachear "Suas playlists" entre aberturas
da aba. Se `PUT /me/player/play` falhar com o cliente local mesmo com dispositivo ativo, testar `OpenUri` do MPRIS como
alternativa e registrar aqui.

Docs: atualizar `linux/README.md` (aba nova, como criar o app do Spotify), `linux/CLAUDE.md` (layout com `features/spotify`
e `tabs/spotify`, aba nova na lista) e regravar as imagens com `npm run screenshots` se a aba aparecer nelas.

## Decisões na implementação

- Terceira opção de player, "Chrome escondido": Web Playback SDK num Chrome/Chromium `--headless=new` com perfil próprio. O Widevine só funciona em origem http(s) (em `file://` o Chrome recusa o EME), por isso a página sai de um `Soup.Server` em `127.0.0.1`, porta livre, com um caminho aleatório por sessão que também protege o endpoint do token. Escopos novos: `streaming`, `user-read-email`, `user-read-private`. Medido no PC do dono: Chrome 158 com Widevine ok, 0,5 a 1,3 GB de RSS na árvore. Com as flags de pouca memória: 10 processos, ~1 GB de RSS e ~400 MB de PSS (antes 15 processos e ~450 MB de PSS). Player que falha encerra o Chrome na hora.
- Player local que não liga (spotifyd ou Chrome) cai para o app do Spotify no mesmo play.
- Player do frodo é experimental: o Spotify recusa a chave das faixas para o librespot em muitas contas recentes (librespot#1649). O frodo reconhece a recusa no stderr do spotifyd, desliga o player, fica no estado "recusado" até Remover e transfere o play para o app.
- Músicas curtidas (`GET /me/tracks`, escopo `user-library-read`) entram como a primeira linha das playlists; quem já estava conectado precisa reconectar para dar o escopo novo.
- Capas: a URL `https` da Web API vai direto no `background-image` do St, como o card de mídia já faz; sem cache próprio.
- "Tocando agora" lê o estado da Web API (poll de 5 s com a aba à vista, progresso interpolado a cada segundo) e controla
  tudo pela Web API, inclusive o player local. O card de mídia da aba Geral segue no MPRIS.
- O SHA-512 de cada asset do spotifyd fica fixo em `spotifyd.const.ts` e no `get.sh` (o `get.test.sh` confere que batem),
  em vez de confiar no `.sha512` baixado da mesma release.
- `/me` só é chamado quando alguém olha (aba ou Configurações › Spotify); ao ligar, o serviço só lê o chaveiro.
- Trocar o Client ID apaga o refresh token e volta para "Não conectado".
