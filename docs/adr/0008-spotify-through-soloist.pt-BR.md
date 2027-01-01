# Spotify toca pelo Soloist, com comandos pelo websocket local

[English](0008-spotify-through-soloist.md)

O player da aba Spotify é o Spotify Soloist oficial, iniciado pela extensão (`Gio.Subprocess`). Conta, playlists, curtidas, busca e transferência vão pela Web API; quando o dispositivo ativo é o próprio Frodo, tocar, pausar, pular, volume, aleatório e repetir vão pelo websocket local do Soloist (`--ws 127.0.0.1:0`), que responde em dezenas de ms contra ~1 s da Web API. A confirmação do estado continua pela leitura do `/me/player`.

É a única exceção ao "sem processo residente" (ADR-0002).

## Opções consideradas

- Só Web API (a decisão anterior, "sem `--ws`"): cada clique levava cerca de 1 s até o som.

## Consequências

O websocket só diz que o comando foi aceito; erro do Soloist não chega à UI, que se corrige na próxima leitura do player.
