# Paridade da pílula do macOS: decisão, falha e alerta do GitHub

Issue #51. Pelo ADR-0001 o Linux define e o macOS acompanha. Decidido com o dono: entram as três atividades e o volume sobe para 2º.

## O que muda no macOS

- **Ordem** (`ActivityKind`): notificação, volume, gravação, permissão, espera, decisão, falha, reunião, GitHub, IA trabalhando, música. IA trabalhando segue antes de música, como já era.
- **Decisão:** `ClaudeSessions.decide` emite `decided` com `DecidedRequest`. O feed mostra "Permitido uma vez" ou "Negado" por 4 s, esconde a espera da mesma sessão nesse tempo, fura tela cheia e janela maximizada e fica ao abrir a ilha. Clique abre a aba IA.
- **Falha** (`FaultKind`): hook ausente (`hooksInstalled()` falso com o Claude ligado), Wi-Fi sem conexão e agenda sem permissão, mais GitHub com token recusado quando o GitHub existir. Prioridade e texto iguais ao Linux (`pickFault`, `FAULT_TEXTS`); o botão leva à aba que resolve.
- **Alerta do GitHub:** serviço que consulta os PRs do usuário pelo GraphQL, com token no Keychain ou do `gh`, classifica como o Linux (`conflict`, `changes`, `ci`, `review`) e avisa na pílula quando um PR muda para um desses tipos. Sem aba GitHub: configuração (token, tipos de alerta) na seção de configurações.

## Fora

- Aba GitHub do macOS.
- Resumo do comando no pedido de permissão (`summary`), que segue só no Linux.

## Verificação

`swift test` no CI (sem Swift na máquina de desenvolvimento) e o `--snapshot` com as novas pílulas.
