# Cotas dos assistentes vêm de onde cada CLI deixa

[English](0006-quotas-from-unofficial-sources.md)

Nenhum assistente publica uma API estável de cota, então cada um é lido de um jeito:

- **Claude:** endpoint OAuth de uso (`api.anthropic.com/api/oauth/usage`) com a credencial que o próprio Claude Code guarda, por perfil (pasta de configuração).
- **Codex:** cauda do arquivo de rollout mais recente que tem `rate_limits`; janela já reiniciada vale 0%.
- **Gemini:** não informa cota. Cada resposta com tokens conta como um pedido contra um limite diário escolhido pelo usuário, que reinicia à meia-noite do Pacífico.

Cada feature converte o próprio dado em `Meter` (`claudeMeters`, `codexMeters`, `geminiMeters`).

## Consequências

Mudança no endpoint ou no formato dos arquivos de qualquer CLI quebra a leitura sem aviso prévio. A cota do Gemini é uma estimativa, não o número do servidor.
