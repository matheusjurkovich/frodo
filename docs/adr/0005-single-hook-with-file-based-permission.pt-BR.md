# Um hook em shell para os três assistentes, com a permissão decidida por arquivos

[English](0005-single-hook-with-file-based-permission.md)

Claude Code, Codex e Gemini CLI chamam o mesmo `shared/hooks/claude-session.sh` (o provedor vai como argumento). Ele grava o estado de cada sessão num arquivo e, no `PermissionRequest`, grava `pending/<sessão>.<pedido>.json` e espera em laço curto por `decisions/<sessão>.<pedido>.json`, que a ilha escreve quando o usuário decide. A ilha só mostra os botões enquanto o `pid` do hook está vivo: hook morto, pedido some. Sem decisão dentro do prazo, o hook sai em silêncio e o assistente cai no próprio diálogo.

Arquivos e polling foram escolhidos porque funcionam igual no Linux e no macOS, não exigem processo nem dependência (`inotifywait`, socket, D-Bus) e sobrevivem a o Frodo estar desligado.

## Consequências

- Um arquivo por pedido, não por sessão: pedidos paralelos (subagentes) e outros eventos da mesma sessão não derrubam a espera.
- Eventos do Gemini são traduzidos para os nomes do Claude na regra pura. O Gemini não aceita decisão pelo hook, então para ele a pílula só avisa e oferece Abrir.
- Se o usuário responde no próprio app, a ilha só fica sabendo no próximo evento da sessão.
