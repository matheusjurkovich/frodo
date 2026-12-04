# Spotify na ilha: controle remoto pelo go-librespot

Substitui as seções 1 (login), 2 (serviço) e 5 (player do frodo) de `2026-12-04-spotify-na-ilha-design.md`. As seções
3 e 4 (aba e configurações) valem com os cortes abaixo.

## Por quê

- Dois logins (app do Spotify com Client ID e player do frodo) confundiam e o primeiro exigia criar um app no painel de
  desenvolvedor.
- O Spotify recusa a chave de áudio (`failed retrieving aes key with code 1`) para clientes não oficiais em parte das
  contas, inclusive a do dono. Medido em 2026-12-04 com o go-librespot 0.10.7: 14 faixas de dois contextos recusadas. O
  spotifyd sofria do mesmo. Contornar exige o plugin PlayPlay (quebra de DRM), fora de questão.
- O token da sessão do go-librespot (`POST /token`) na Web API pública volta `429` em tudo, até em `/me`.

Decisão do dono (2026-12-04): a ilha vira controle remoto. O som sai de outro dispositivo da conta (celular, app oficial,
caixa); o frodo não toca nada.

## Desenho

- **Um login só:** o pareamento do go-librespot (`credentials.type=device_auth`, `spotify.com/pair`). Somem Client ID,
  painel de desenvolvedor, OAuth PKCE, `Soup.Server`, chaveiro e as chaves `spotify-client-id`, `spotify-player` e
  `librespot-idle-minutes`.
- **go-librespot como sessão:** liga quando a aba Spotify aparece (já logado) ou ao clicar em Entrar; desliga 5 min depois
  de a aba sair de vista, no `disable()` e no Remover. Servidor HTTP só em `localhost:43118`, `metadata.enabled` (listas de
  faixas) e `search.enabled` (busca). MPRIS desligado: ele não toca, então não deve aparecer no card de mídia.
- **API local no lugar da Web API:**
  - Conta: `GET /status` (`username`).
  - Playlists: `GET /library/playlists` (todas as do usuário, inclusive de outras pessoas).
  - Faixas de playlist e Músicas curtidas: `GET /context/tracks?uri=` (curtidas: `spotify:collection:tracks`), repetindo
    até `ready` e `cached == length` ou 10 s.
  - Busca: `GET /search/{tracks,artists,albums,playlists}`. Só existe a partir da release seguinte à 0.10.7; até lá
    responde 404 e a aba diz que a busca chega com a próxima versão do player.
  - Dispositivos e "Tocando agora": `GET /connect/devices` (lista e `now_playing` do dispositivo ativo), lido a cada 5 s
    com a aba à vista. Sem capa: o `now_playing` não traz imagem.
  - Comandos: `POST /connect/command` no dispositivo ativo (`pause`, `resume`, `skip_next`, `skip_prev`, `set_volume`,
    `play`). Sem dispositivo ativo, o play vai para o primeiro que aceita transferência; sem nenhum, aviso "Abra o
    Spotify no celular ou no computador". Aleatório e repetir saem: o comando remoto não tem esses endpoints.
  - Trocar de dispositivo: `POST /connect/transfer`.
  - Play: contexto e faixa (`skip_to_uri`). Música da busca toca no álbum dela; curtidas tocam como
    `spotify:user:<username>:collection`.
- O dispositivo "frodo" do próprio go-librespot fica fora da lista "Tocando em".

## Na UI

- Aba: o portão mostra "Instale o player" (abre as configurações), "Entre com o Spotify" (liga o go-librespot e abre o
  pareamento) ou "Termine o login no navegador" (abrir de novo, cancelar).
- Configurações › Spotify: um grupo "Conta" com o estado do player e um botão por estado (Instalar, Entrar, Cancelar,
  Remover). Somem "Tocar com", "Desligar o player sem uso" e o grupo "App do Spotify".

## Riscos

- Não oficial: o Spotify pode mudar o protocolo; a versão fixa é atualizada.
- A busca depende de uma release nova do go-librespot e é experimental nele (hash de query interna).
