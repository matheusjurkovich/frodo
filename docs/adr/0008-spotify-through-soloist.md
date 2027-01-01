# Spotify plays through Soloist, with commands over the local websocket

[Português](0008-spotify-through-soloist.pt-BR.md)

The player of the Spotify tab is the official Spotify Soloist, started by the extension (`Gio.Subprocess`). Account, playlists, liked songs, search and transfer go through the Web API; when the active device is Frodo itself, play, pause, skip, volume, shuffle and repeat go through Soloist's local websocket (`--ws 127.0.0.1:0`), which responds in tens of ms against ~1 s for the Web API. The state is still confirmed by reading `/me/player`.

It is the only exception to "no resident process" (ADR-0002).

## Considered Options

- Web API only (the previous decision, "without `--ws`"): each click took about 1 s to reach the sound.

## Consequences

The websocket only says that the command was accepted; a Soloist error does not reach the UI, which corrects itself at the next read of the player.
