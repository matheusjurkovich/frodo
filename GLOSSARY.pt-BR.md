# Frodo

[English](GLOSSARY.md)

Uma dynamic island no desktop (GNOME Shell e macOS) para quem trabalha com assistentes de código no terminal: mostra o que está acontecendo e o que pede ação, sem trocar de janela. O termo em negrito é o da UI; entre parênteses, o nome que o código usa.

## A ilha

**Ilha** (`Island`):
A superfície única do Frodo, presa a uma borda da tela, que alterna entre pílula e ilha aberta.
_Avoid_: painel, janela, popup

**Pílula** (`Pill`):
A ilha fechada: uma faixa estreita que mostra o repouso ou uma atividade.
_Avoid_: barra, closed (fora dos nomes de chave já gravados)

**Ilha aberta**:
A ilha expandida, com cabeçalho, abas e configurações.
_Avoid_: painel, drawer

**Lingueta** (`tongue`):
O resto visível da ilha quando uma janela maximizada cobre a pílula; passar o ponteiro traz a pílula de volta.
_Avoid_: handle, aba

**Cobertura** (`Cover`, `covered`):
Estado em que uma janela maximizada ou em tela cheia ocupa o lugar da pílula e a esconde.
_Avoid_: oclusão

**Espiada da hora** (`peek`):
Volta curta e periódica da pílula, só com a hora, enquanto ela está escondida por tela cheia.
_Avoid_: preview, flash

**Posição** (`PillPosition`):
Um dos oito lugares onde a ilha mora: topo, meio das laterais ou base, à esquerda, ao centro ou à direita.

**Fundo** (`SurfaceStyle`):
A aparência da superfície da ilha: Sólido (`solid`), Fosco (`frosted`) ou Translúcido (`clear`). Fosco e Translúcido são o vidro (`glass`).
_Avoid_: tema, transparência

**Aba** (`TabId`):
Uma página da ilha aberta: Geral, Calendário, Áreas de trabalho, IA, Notificações, Desempenho, Mixer, GitHub ou Spotify.

**Esqueleto** (`Skeleton`):
Linhas cinza pulsando que ocupam o lugar do conteúdo de uma aba enquanto ele carrega, com a mesma altura, para a ilha aberta não saltar quando os dados chegam.
_Avoid_: loading, carregando, spinner

**Idioma** (`Language`, `LanguageChoice`):
A língua em que o Frodo mostra os textos. Automático (`auto`) segue o idioma do computador e cai em inglês quando o Frodo não o fala. Só no Linux.
_Avoid_: locale (é o formato de número e data)

**Catálogo** (`Catalog`, `t`):
Todos os textos da UI em um idioma.
_Avoid_: tradução (é o texto, não o conjunto), dicionário

## A pílula

**Repouso** (`idle view`):
O que a pílula mostra quando não há atividade: os itens escolhidos pelo usuário.
_Avoid_: estado ocioso, idle (que é status de sessão)

**Item da pílula** (`ClosedItem`):
Um dado mostrado no repouso: hora, data, bateria, RAM, uma cota, contagem de notificações, alertas do GitHub, mídia tocando e afins.

**Mídia tocando** (`ClosedItem` `media`, `pill-media`):
O item da pílula com a capa do que toca agora num player MPRIS (Spotify, YouTube Music e afins) ou no player do frodo (Soloist, pela Web API), sozinha, com a música ou com o álbum; some quando nada toca.
_Avoid_: música (é a atividade), player

**Modo da pílula** (`ClosedMode`):
Como o repouso arruma os itens: mínimo (`minimal`), compacto (`compact`) ou rotativo (`rotating`, um item de texto por vez).

**Atividade** (`PillActivity`):
Algo que está acontecendo e toma o lugar do repouso: gravação de tela, pedido de permissão, sessão esperando, decisão, falha, reunião, notificação, alerta do GitHub, volume, sessão trabalhando ou música.
_Avoid_: evento, estado

**Prioridade** (`ACTIVITY_KINDS`):
A ordem fixa entre os tipos de atividade; a de prioridade mais alta ocupa a pílula.

**Família do estado** (`StateFamily`, no macOS):
A cor que uma atividade pede na pílula: perigo, aviso, info ou ok; sem família, a pílula fica neutra. As cores estão no `DESIGN.pt-BR.md`.
_Avoid_: tom, nível (é da cota), severidade

**Fila** (`activity-queue`, chip `+N`):
As atividades que esperam a vez atrás da que está na pílula.

**Falha** (`FaultKind`):
Problema que impede o Frodo de funcionar e tem um botão que resolve: token do GitHub inválido, Wi-Fi caído, hook ausente ou conta de agenda pedindo atenção.
_Avoid_: erro, alerta, aviso

## Assistentes de IA

**Assistente** (`AiProvider`):
Um CLI de código acompanhado pelo Frodo: Claude Code, Codex ou Gemini CLI. Pode ser ligado ou desligado.
_Avoid_: agente, modelo; "provedor" só no código

**Sessão** (`SessionState`):
Uma conversa de um assistente num diretório, acompanhada pelo hook do início ao fim.
_Avoid_: janela de 5 h (ver **Janela de cota**), conversa

**Status da sessão** (`SessionStatus`):
Trabalhando (`working`), Aguardando você (`waiting`, pedido de permissão aberto), Concluída (`done`) ou Ociosa (`idle`). Concluída vira Ociosa depois de 30 min sem evento.

**Passo** (`step`):
A descrição curta do que a sessão está fazendo agora (ferramenta e alvo, "Pensando", "Compactando contexto").

**Hook** (`claude-session.sh`):
O script que cada assistente chama a cada evento de sessão e que entrega o pedido de permissão à ilha.

**Pedido de permissão** (`PendingRequest`):
Um pedido de um assistente para usar uma ferramenta, aberto enquanto o hook que o fez está vivo.
_Avoid_: prompt, aprovação

**Decisão** (`Decision`, `DecidedRequest`):
A resposta do usuário a um pedido de permissão: permitir uma vez (`allow`) ou negar (`deny`).

**Marca de vivo** (`alive`):
O arquivo em que a extensão avisa o hook que a ilha decide pedidos de permissão. Sem ela (extensão desligada ou "Permitir e negar pela pílula", `pill-decisions`, desligado), o hook não espera e o pedido fica no diálogo do assistente.
_Avoid_: lock, heartbeat

**Perfil do Claude** (`ClaudeProfile`):
Uma conta do Claude Code identificada pela sua pasta de configuração; um deles é o ativo.
_Avoid_: conta, usuário

**Cota** (`Meter`):
Quanto de um limite de uso de um assistente já foi gasto, em porcentagem, com quando reinicia.
_Avoid_: uso, limite, medidor (fora do código)

**Janela de cota** (`UsageWindow`, `WindowRole`):
O período que uma cota mede: a de 5 horas (`session`), a semanal (`weekly`) ou a diária (Gemini).
_Avoid_: sessão (ver **Sessão**)

**Nível** (`Level`):
A gravidade de uma cota: ok, aviso (`warn`) ou crítico (`crit`).

**Consumo** (`ConsumptionSummary`):
Os tokens gastos por um assistente num período (hoje, 7 ou 30 dias), por modelo, projeto e hora.
_Avoid_: uso, cota

**Transcrição** (`transcript`):
O registro em disco de uma sessão, de onde saem consumo, modelo e contexto.

## GitHub

**PR classificado** (`ClassifiedPr`, `PrKind`):
Um pull request do usuário com o que ele pede agora: conflito, alteração pedida, CI falhando, revisão pedida ou pronto.

**Alerta do GitHub** (`GitHubAlertKind`):
Um PR classificado que pede ação do usuário (qualquer tipo menos pronto), não silenciado e de um tipo ligado nas configurações.
_Avoid_: notificação, aviso

**Silenciar** (`muted`):
Tirar um PR dos alertas até o usuário reativar ou o PR sair da lista.

## Resto do desktop

**Notificação interceptada** (`InterceptedNotification`):
Uma notificação de outro app que o Frodo captura do GNOME e mostra na pílula e na aba Notificações. **Fechar** (`closeNotification`, o X da pílula) só a tira da pílula; **dispensar** (`dismiss`, o X da aba) a apaga do GNOME.
_Avoid_: alerta

**Aviso do Frodo** (`*Alert`, `Notifier`, `GitHubNotifier`):
Uma notificação que o próprio Frodo manda ao sistema: cota que subiu de nível ou renovou, sessão concluída, alerta novo do GitHub, RAM alta, bateria baixa ou cheia.
_Avoid_: alerta, notificação (sem qualificar)

**Reunião** (`UpcomingMeeting`):
O próximo evento da agenda com horário, mostrado na pílula alguns minutos antes, com Entrar quando tem link.
_Avoid_: evento, compromisso

**Empréstimo** (`ActorLoan`):
Uso, dentro da ilha, de um controle nativo do sistema, devolvido ao lugar original quando a ilha fecha.

## O site

**Cena** (`scene`):
Um momento da landing page: uma frase com a sua pílula, uma aba da ilha aberta ou a instalação. A rolagem escolhe a cena.
_Avoid_: seção, slide

**Forma** (`shape`):
O corpo preto único que passa de cena em cena e recebe a pílula, a ilha aberta ou a instalação.
_Avoid_: card, container

## Ambiguidades abertas

- **"Claude" nomeia coisas dos três assistentes.** `ClaudeSessions`, as atividades `claude-permission`, `claude-waiting` e `claude-working`, a aba `claude` (rótulo "IA") e o próprio `claude-session.sh` servem também ao Codex e ao Gemini. Termo de domínio: **Sessão**, **Pedido de permissão** e aba **IA**; "Claude" só para o que é só do Claude (perfis, cota pela API OAuth).
- **"Sessão" tem dois sentidos.** Conversa de um assistente (`SessionState`) e janela de cota de 5 horas (`WindowRole 'session'`, itens `claude-session` e `codex-session`). O glossário fixa **Sessão** para a conversa e **Janela de cota** para o período.
- **"Alerta" e "aviso" cobrem quatro coisas.** Alerta do GitHub (`github-alerts`), aviso de cota por notificação (`QuotaAlerts`, `QuotaNotice`), aviso de bateria (`battery-alert`), aviso de sessão terminada (`done-alert`). Só o do GitHub é um conceito na UI; os outros são **Avisos do Frodo**.
- **"Nível" tem três escalas.** `Level` (ok/warn/crit) das cotas, `BatteryAlertLevel` (none/low/critical/full) e `VolumeLevel` (muted/low/medium/high).
- **Agenda, calendário e reunião.** A falha da conta de agenda se chama `agenda` em `FaultKind`, mas a entrada que a alimenta é `calendarAttention` e a feature é `meetings`; a aba é Calendário.
- **"Mídia" é atividade e é item.** A atividade `media` (música, na UI) toma a pílula por alguns segundos quando uma faixa começa; o item `media` (**Mídia tocando**) fica no repouso enquanto toca. Os dois leem o mesmo `MediaService`.
- **"Idle" e "repouso".** `idle` é status de sessão (parada) e também o nome da visão de repouso da pílula (`idle-view`).
- **"Closed" e "pílula".** As chaves gravadas falam em `closed-items` e `closed-mode`; o resto do código e a UI falam em pílula.
- **Fundo `clear` aparece como Translúcido** na UI.
- **Sessão concluída tem três nomes.** `done` no status, `finishedSessions` na regra que detecta a passagem de trabalhando para concluída, e "Pronto" no título do aviso.
- **Ociosa tem duas origens.** O hook diz que a sessão está parada (`SessionStart`, `idle_prompt`) ou a sessão concluída envelheceu 30 min (`displayStatus`). A UI não distingue.
- **"Alarm" e "alert" para a mesma coisa.** O aviso de RAM é `MemoryAlert` com estado `memoryAlarm`/`#alarmed`.
- **"Notice" tem quatro usos.** Texto de aviso de cota (`QuotaNotice`, no macOS `AlertNotice`, que serve também à sessão concluída), antecedência da reunião (`meeting-notice-minutes`), tupla de notificação da bateria e um timer de UI (`NOTICE_MS`).
- **"Superfície" é fundo e é ator.** `SurfaceStyle` é o **Fundo**; `island-surface.ts` é o conjunto de atores da ilha (fundo, painel, lingueta, pílula).
- **Uma cota tem cinco nomes no código.** `Meter`, `QuotaReading`, `UsageReading`, `QuotaItem` e `UsageSegment` falam do mesmo número; a UI diz "Uso" nas configurações e "Consumo" para tokens.

### Divergências entre Linux e macOS

- **Prioridade das atividades.** Mesma ordem nas duas, menos IA trabalhando, que vem antes de música no macOS.
- **GitHub.** O macOS não tem a aba: só o Alerta do GitHub na pílula e a falha de token, com o login do `gh` (sem token próprio, escopo por repositório, silenciar PR nem notificação), desligado por padrão.
- **Falha de Wi-Fi.** No Linux é a conexão que falhou (NetworkManager); no macOS é o Wi-Fi ligado sem rede nenhuma (`NWPathMonitor`), porque o sistema não expõe a tentativa que falhou. A falha de agenda no macOS é o acesso ao calendário negado.
- **Período do consumo.** `today|7d|30d` no Linux, `today|week|month` no macOS.
- **Rótulos.** A aba Mixer é "Volume por app" no Linux e "Mixer de volume" no macOS; a janela de 5 h é "Sessão do Claude" no Linux e "Claude · sessão" / "Codex · 5 h" no macOS; a seção de tela é `screen` no Linux e `display` no macOS.
