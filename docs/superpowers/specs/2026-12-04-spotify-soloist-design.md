# Spotify na ilha: Soloist toca, Web API lista e busca

Substitui a seção 5 (player do frodo) de `2026-12-04-spotify-na-ilha-design.md`. As seções 1 a 4 (login PKCE, serviço
pela Web API, aba e configurações) valem, com os cortes abaixo.

## Por quê

- O Spotify recusa a chave de áudio (`aes key with code 1`) a clientes não oficiais em contas novas. Medido em 2026-12-04
  na conta do dono, Premium: spotifyd, go-librespot 0.10.7 (96, 160 e 320 kbps) e librespot 0.8.0, todos recusados.
  Resposta do Spotify citada pelo go-librespot (#279): esses dispositivos estão sendo desativados e contas novas não podem
  mais ser habilitadas. Contornar exige quebrar o DRM (PlayPlay), fora de questão.
- O Chrome escondido tocava, mas gastava perto de 1 GB.
- O [Spotify Soloist](https://developer.spotify.com/documentation/soloist) é o cliente headless oficial. Medido: toca na
  conta do dono, uns 29 MB parado e 49 MB tocando (PSS do processo e do crashpad).

Decisão do dono (2026-12-04): Soloist como único player, Web API para conta, playlists, curtidas, busca e controle.

## Soloist

- **Instalação:** botão Instalar baixa `https://soloist-builds.spotifycdn.com/soloist_release_<arch>.tar.gz`
  (`x86_64`, `arm64`, `arm32`) do servidor do Spotify e extrai `soloist` para `~/.local/share/frodo/bin/`. Sem checksum
  publicado: a garantia é o HTTPS do domínio do Spotify. O binário nunca vai no zip da extensão (o Spotify pede para não
  redistribuir). Com `soloist` no `PATH`, usa esse.
- **Validade:** cada build expira 90 dias depois da data dele (sai com código 10). A data vem do `soloist --version`
  (`(AAAAMMDD)`), gravada ao instalar. Faltando 7 dias ou menos, o próximo play baixa a build nova antes de ligar.
- **Chave:** cada pessoa cria a sua em `developer.spotify.com/dashboard/soloist` e cola em Configurações › Spotify. O
  frodo grava com `soloist setup-api-key --data-dir …` pela entrada padrão; a chave nunca vai para o GSettings nem para
  argumento de processo.
- **Pareamento:** uma vez. "Parear" liga o Soloist; o log mostra `waiting for login` e a pessoa escolhe "frodo" no app
  do Spotify (celular ou computador, mesma rede). Pronto quando o log diz `logged in as`; a sessão fica em
  `~/.local/share/frodo/soloist/settings/Users/<usuário>-user`.
- **Ligar e desligar:** liga quando a pessoa toca algo sem dispositivo ativo ou escolhe "Este computador (frodo)";
  desliga no `disable()`, ao desconectar a Web API, no Remover e depois de `soloist-idle-minutes` (5, 15, 30, 60; padrão 15) sem tocar, contados pelas linhas `playing`/`paused` do log. Duas quedas em um minuto viram erro.
- **Comando:** `soloist -n frodo -D ~/.local/share/frodo/soloist -C ~/.cache/frodo/soloist -i 70 --ws 127.0.0.1:0`. A
  Web API vê o Soloist como dispositivo `frodo` (tipo speaker) poucos segundos depois de ligar. Os controles do player
  com o frodo ativo vão pelo websocket: `2026-12-04-spotify-soloist-ws-design.md`.

## Cortes

- Saem a opção "App do Spotify" e a chave `spotify-player`: o Soloist é o único player do frodo. Outros dispositivos da
  conta continuam em "Tocando em".
- Saem o go-librespot, o spotifyd e o Chrome escondido.

## Riscos

- O Soloist é novo (agosto de 2026) e o Spotify pode mudar a validade, a chave ou os termos.
- A build expira: sem rede no dia da troca, o player fica parado até baixar.
