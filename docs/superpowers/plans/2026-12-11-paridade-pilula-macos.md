# Plano: paridade da pílula do macOS

Spec: `docs/superpowers/specs/2026-12-11-paridade-pilula-macos-design.md`. Um PR por parte, cada um com os testes antes.

1. **Ordem e Decisão.** `ActivityKind` na ordem do Linux; `DecidedRequest` e `SessionsSource.decided`; `ActivityFeed` com o relógio de 4 s; `breaksThroughCover` com a decisão; `DecisionContent` e snapshot `pilula-decisao`.
2. **Falha.** `FaultKind` e `pickFault` no FrodoCore com testes; fontes de hook (`ClaudeSessions`), Wi-Fi (`NWPathMonitor`) e agenda (autorização do EventKit) no FrodoPlatform; `FaultContent` com o botão que abre a aba.
3. **Alerta do GitHub.** Classificação e `newAlerts` no FrodoCore, portados dos specs do Linux; cliente GraphQL e token no FrodoPlatform; `GitHubService` com polling; atividade `github` no feed; seção nas configurações; falha `github` com token recusado.
