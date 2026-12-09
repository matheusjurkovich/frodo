# Camadas por domínio, com as fronteiras impostas pelo lint

No Linux o código é agrupado por domínio, não por tipo técnico, e import só desce: `app → pill, tabs → features → settings → shared`. Dentro de `features/<domínio>/`, a regra pura (`<assunto>.ts`, testável no `gjs` sem shell) é separada do serviço (`<assunto>-service.ts`, `<assunto>-client.ts`), o único que pode importar `gi://` ou `resource://`. Feature não importa outra feature, aba não importa outra aba e aba fala com a ilha só pelo `IslandHandle`. API privada do GNOME Shell mora só em `shared/shell-internals.ts`. Tudo isso é verificado pelo ESLint (`no-restricted-imports`), não por convenção.

No macOS a mesma regra é imposta pelos alvos do SwiftPM: `Frodo → FrodoPlatform → FrodoCore`, com `FrodoCore` só em Foundation.

## Considered Options

- Pastas por tipo técnico (`core/`, `services/`, `ui/`), o layout anterior: um assunto como "mídia" morava em três pastas com arquivos de mesmo nome.
- Alias de import: o `tsc` não reescreve `paths` e o GJS carrega o caminho literal, então os imports seguem relativos com `.js`.

## Consequences

O que duas features precisam em comum sobe para `shared/` (por exemplo `Meter`, `ConsumptionSource`, `AiProvider`), mesmo quando o nome é de domínio. A pílula combina várias features e por isso é uma camada de tela, ao lado das abas.
