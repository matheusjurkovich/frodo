# Spotify: comandos pelo websocket do Soloist

Revê a decisão "Sem `--ws`" de `2026-12-04-spotify-soloist-design.md`.

## Por quê

Pela Web API, cada comando vai ao servidor do Spotify e volta ao Soloist: cerca de 1 s do clique ao som. O
[websocket do Soloist](https://developer.spotify.com/documentation/soloist/reference/websocket-api) recebe o comando
na própria máquina.

Medido em 2026-12-04 (Soloist 2.0.0.5, 8 amostras por comando, do envio no websocket até o som mudar no monitor do
PipeWire, mediana):

| Comando | Websocket                          | Web API (medida anterior) |
| ------- | ---------------------------------- | ------------------------- |
| Retomar | 15 ms                              | ~1 s                      |
| Volume  | 25 ms                              | ~1 s                      |
| Próxima | 116 ms                             | ~1 s                      |
| Pausar  | 260 ms (fade de 254 ms do Soloist) | ~1 s                      |

Só a requisição HTTPS para `api.spotify.com` já custa uns 180 ms, antes do caminho do servidor até o Soloist.

## Como

- O Soloist liga com `--ws 127.0.0.1:0`; a porta sai de `ws.port` (e o endereço de `ws.addr`) no data dir.
- O websocket não tem autenticação: só escuta no loopback.
- O frodo abre a conexão (`Soup`) quando o log diz `logged in as`, `playing` ou `paused`, e fecha quando o processo
  sai. Conexão caída reabre no próximo comando, que vai pela Web API enquanto isso.
- Quando o dispositivo ativo do `/me/player` é o frodo, `pause`, `resume`, `next`, `previous`, `setVolume`,
  `setShuffle` e `setRepeat` vão pelo websocket (`pause`, `play`, `skip_next`, `skip_prev`, `set_volume`,
  `set_shuffle`, `set_repeat_context` + `set_repeat_track`). Outros dispositivos, `play` de um item, `transfer` e
  `playLocal` seguem pela Web API.
- A UI continua otimista e a confirmação continua pela leitura do `/me/player`; os eventos do websocket são ignorados.

## Riscos

- `command_result` só diz que o comando foi aceito; erro do Soloist (sem login, por exemplo) não volta para a UI, que
  corrige pela próxima leitura do player.
