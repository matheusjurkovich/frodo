# Frodo para Linux

[English](README.md)

Versão GNOME Shell do [Frodo](../README.pt-BR.md). Dynamic island leve para GNOME Shell 50. A pílula mostra hora, bateria, RAM e uso do Claude Code, Codex e Gemini CLI e muda conforme o que acontece no sistema; ao abrir, vira uma ilha com nove abas, uma delas com os pull requests do GitHub que precisam de você e outra com o Spotify.

Roda dentro do próprio gnome-shell, sem processo extra. A exceção é o player opcional da aba [Spotify](#spotify).

<p align="center"><img src="docs/pt-BR/demo.gif" alt="O Claude pede para rodar um comando, a pílula mostra Negar e Permitir uma vez e confirma; depois a ilha abre nas abas IA e GitHub" width="720"></p>

- [Requisitos](#requisitos) e [Instalação](#instalação)
- [Sessões do Claude Code](#sessões-do-claude-code), [Codex e Gemini CLI](#codex-e-gemini-cli)
- [Abas](#abas), [GitHub](#github) e [Spotify](#spotify)
- [Estados da pílula](#estados-da-pílula), [Atalhos](#atalhos-do-pedido-de-permissão) e [Teclado](#teclado)
- [Posição](#posição), [Fundo](#fundo) e [Animações](#animações)

Para compilar, testar ou mexer no código, veja o [`CONTRIBUTING.pt-BR.md`](CONTRIBUTING.pt-BR.md).

## Requisitos

- GNOME Shell 50 (Wayland)
- `glib-compile-schemas`, usado pelo `get.sh`

## Instalação

### Com um comando

```bash
curl -fsSL https://raw.githubusercontent.com/matheusjurkovich/frodo/master/linux/get.sh | sh
```

O `get.sh` baixa o zip da release `linux-v*` mais nova, instala com `gnome-extensions`, compila o schema, põe as [logos](#logos) na pasta do usuário e liga a extensão; não precisa clonar o repositório nem de Node. Rodar de novo atualiza. No Wayland, saia e entre na sessão para carregar. Se a extensão estiver instalada pelo `install.sh` (link para `dist/`), ele para sem mexer.

### Pela release

Baixe o `frodo-linux-<versão>.zip` da [página de releases](https://github.com/matheusjurkovich/frodo/releases) (tags `linux-v*`) e instale:

```bash
gnome-extensions install --force frodo-linux-<versão>.zip
```

Saia e entre na sessão e depois ligue com `gnome-extensions enable frodo@matheusjurkovich.github.io`.

### Logos

O pacote da extensão usa ícones genéricos no lugar das logos do Claude, do Codex, do Google e do Spotify. Para ver as logos, baixe o `frodo-logos.zip` da mesma release e extraia na pasta de ícones do usuário (o `get.sh` já faz isso):

```bash
unzip -o frodo-logos.zip -d ~/.local/share/frodo/icons
```

Qualquer `frodo-<nome>-symbolic.svg` nessa pasta troca o ícone de mesmo nome do pacote. Para voltar aos genéricos, apague a pasta e entre de novo na sessão.

### Desinstalar

Antes de desinstalar, clique em **Remover hook** em Configurações › IA nos assistentes em que você instalou o hook. Sem isso, eles continuam chamando um script que não existe mais.

## Sessões do Claude Code

A aba IA mostra as sessões do Claude Code, e a pílula mostra os pedidos de permissão, a partir de um hook. Para instalar, abra Configurações › IA › Claude Code e clique em **Instalar hook** (o aviso da aba IA tem o mesmo botão). O Frodo acrescenta o hook ao `~/.claude/settings.json` sem mexer nos que já existem, e o arquivo anterior fica em `settings.json.frodo.bak`. Reinicie o Claude Code depois. Com o hook instalado, o mesmo botão vira **Remover hook** e tira só o que é do Frodo.

Cada perfil do Claude Code (`CLAUDE_CONFIG_DIR`, como `~/.claude-trabalho`) tem o próprio `settings.json`, e o botão só grava no `~/.claude`. Nos outros perfis, instale à mão; sem o hook, as sessões daquele perfil não aparecem.

<details>
<summary>Instalar à mão: bloco <code>hooks</code> para o <code>settings.json</code></summary>

Acrescente o bloco ao `settings.json` do perfil, junto com o que já houver em `hooks`. É o mesmo comando em todos os eventos.

```json
{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io/hooks/claude-session.sh"
          }
        ]
      }
    ],
    "UserPromptSubmit": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io/hooks/claude-session.sh"
          }
        ]
      }
    ],
    "PreToolUse": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io/hooks/claude-session.sh"
          }
        ]
      }
    ],
    "PostToolUse": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io/hooks/claude-session.sh"
          }
        ]
      }
    ],
    "PostToolUseFailure": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io/hooks/claude-session.sh"
          }
        ]
      }
    ],
    "PermissionRequest": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io/hooks/claude-session.sh"
          }
        ]
      }
    ],
    "Notification": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io/hooks/claude-session.sh"
          }
        ]
      }
    ],
    "PreCompact": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io/hooks/claude-session.sh"
          }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io/hooks/claude-session.sh"
          }
        ]
      }
    ],
    "SessionEnd": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io/hooks/claude-session.sh"
          }
        ]
      }
    ]
  }
}
```

</details>

A linha expandida de uma sessão tem Abrir no terminal, que fica apagado com "Janela não encontrada" quando nenhuma janela aparece na cadeia de processos da sessão (dentro do tmux, por exemplo), e, nas ociosas, Tirar da lista, que não fecha a ilha. Sem sessões, a aba diz se falta instalar o hook do assistente mostrado ou se basta abri-lo no terminal.

### Permitir pela ilha

A pílula e a linha da sessão na aba IA (numa caixa âmbar com o comando inteiro, sem precisar expandir; ferramenta MCP aparece como `ação (servidor)`) mostram Negar e Permitir uma vez enquanto o pedido estiver aberto. Negar manda "Denied from the Frodo island." e o Claude segue trabalhando. O Codex funciona do mesmo jeito, e o diálogo do próprio Claude Code continua valendo.

A ilha espera a sua resposta por até 590 s em sessões do Claude desktop e 15 s nas demais. Passado esse tempo, ou no Gemini CLI, que não manda o pedido para a ilha, a linha da sessão mostra "Responda no terminal" com o passo. Com "Permitir e negar pela pílula" desligado, o pedido segue só no diálogo, sem atraso.

O `timeout` do `PermissionRequest` no `settings.json` precisa ficar ausente (padrão de 600 s) ou ser 600; com um valor menor, o Claude Code mata a espera antes do clique.

### Codex e Gemini CLI

Em Configurações › IA, cada um tem o próprio **Instalar hook**, que grava em `~/.codex/hooks.json` (ou `$CODEX_HOME`) e em `~/.gemini/settings.json`, sem mexer nos hooks que já existem (o arquivo anterior fica em `<arquivo>.frodo.bak`). Reinicie o CLI depois; o Codex pede para confiar no hook novo.

- **Codex:** sessões com status e pedidos de permissão permitidos ou negados pela ilha, como no Claude Code. Cotas (janela de 5 h e semana) e consumo vêm de `~/.codex/sessions/**/rollout-*.jsonl`.
- **Gemini CLI:** só status. O Gemini não deixa responder pedidos por hook (`BeforeTool` com `allow` não pula a confirmação e `Notification` é só aviso), então a pílula avisa e oferece Abrir. Consumo vem de `~/.gemini/tmp/*/chats/`; a cota é estimada contando os pedidos desde a meia-noite do Pacífico contra o limite escolhido (1.000, 1.500 ou 2.000).

## Abas

| Aba               | O que mostra                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Geral             | Controles do Quick Settings nativo (emprestados enquanto a aba está aberta): Wi-Fi, Bluetooth, modo de energia e não perturbe, com modo avião, luz noturna e estilo escuro recolhidos em Mais ajustes, ao lado de som, microfone e brilho com o dispositivo de cada um; embaixo, o player numa linha (capa, faixa, progresso e controles, só quando algo toca), atalhos e programas abertos (com janela e, em "Em segundo plano", os da bandeja e do portal; o x no canto fecha) |
| Calendário        | Grade do mês e lista de eventos do calendário nativo                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Áreas de trabalho | Uma miniatura por área de trabalho, com as janelas abertas; clicar ativa a área, e há o card Nova área                                                                                                                                                                                                                                                                                                                                                                           |
| IA                | Claude Code, Codex e Gemini CLI. Em Todos, a lista única de sessões e, embaixo, uma faixa com as duas cotas de cada assistente, que abre os detalhes dele; em cada um, limites, consumo de tokens e as sessões dele. A cota do Gemini é estimada pelos pedidos do dia, porque o CLI não a informa. O contador âmbar no cabeçalho diz quantas sessões esperam você                                                                                                                |
| Notificações      | Lista de notificações (clicar abre o app dela), não perturbe e limpar tudo                                                                                                                                                                                                                                                                                                                                                                                                       |
| Desempenho        | CPU, memória, GPU e disco, com histórico de 60 s (sem leitura de GPU, como na NVIDIA proprietária, o card dela some); os 5 processos que mais gastam, ordenáveis por CPU, RAM ou GPU (por GPU, só quem está usando), com botão para encerrar (pede confirmação; processos de outro usuário ou essenciais à sessão têm cadeado). Só lê `/proc` com a aba aberta                                                                                                                   |
| Volume por app    | Volume e silenciar de cada app com som aberto (mais Sons do sistema), a saída e o microfone com troca de dispositivo e os apps usando o microfone, cada um com Silenciar/Ativar                                                                                                                                                                                                                                                                                                  |
| GitHub            | Seus pull requests abertos que precisam de algo (conflito, alterações pedidas, CI falhando, pronto para merge) e as revisões pedidas a você, numa coluna só, com filtros, detalhe de cada PR, checks, a conta no rodapé e o contador de alertas no cabeçalho. Veja [GitHub](#github)                                                                                                                                                                                             |
| Spotify           | Pesquisa de músicas, artistas, álbuns e playlists, Suas playlists e Músicas curtidas, Tocando agora com controles e volume, Tocando em para trocar o dispositivo e a conta no rodapé. Toca neste computador pelo Spotify Soloist. Veja [Spotify](#spotify)                                                                                                                                                                                                                       |

A ordem padrão é Geral, Spotify, IA, GitHub, Notificações e Calendário; Áreas de trabalho, Volume por app ("Volume" no cabeçalho) e Desempenho vêm desligadas, porque o GNOME já cobre o básico delas, e ligam em Configurações › Abas. Com até 5 abas visíveis, todas mostram o nome no cabeçalho; com mais, só a selecionada, e as outras ficam só com o ícone (e o contador, quando há).

<table>
  <tr>
    <td width="50%"><img src="docs/pt-BR/general.png" alt="Aba Geral: Wi-Fi, modo de energia, não perturbe, Mais ajustes, volume, microfone, o player tocando e atalhos"><br><sub>Geral</sub></td>
    <td width="50%"><img src="docs/pt-BR/calendar.png" alt="Aba Calendário: grade do mês e eventos de hoje"><br><sub>Calendário</sub></td>
  </tr>
  <tr>
    <td><img src="docs/pt-BR/ai.png" alt="Aba IA: cards do Claude, Codex e Gemini e a lista de sessões"><br><sub>IA</sub></td>
    <td><img src="docs/pt-BR/notifications.png" alt="Aba Notificações com um alerta do GitHub e um e-mail"><br><sub>Notificações</sub></td>
  </tr>
  <tr>
    <td><img src="docs/pt-BR/performance.png" alt="Aba Desempenho: CPU, memória, GPU, disco e processos"><br><sub>Desempenho</sub></td>
    <td><img src="docs/pt-BR/workspaces.png" alt="Aba Áreas de trabalho com duas áreas e o card Nova área"><br><sub>Áreas de trabalho</sub></td>
  </tr>
  <tr>
    <td><img src="docs/pt-BR/github.png" alt="Aba GitHub: filtros, PRs com conflito, alterações pedidas, CI falhando, revisões e pronto para merge"><br><sub>GitHub</sub></td>
    <td><img src="docs/pt-BR/github-conflict.png" alt="Aba GitHub com um PR em conflito aberto: comando de rebase, checks e botões"><br><sub>GitHub · PR em conflito</sub></td>
  </tr>
</table>

A engrenagem do cabeçalho abre as configurações, todas dentro da ilha, numa barra lateral com oito seções: Geral (idioma, comportamento e atalhos), Tela e posição (grade 3×3, monitores, fundo e barra superior), Pílula, Abas, IA (intervalo de atualização, restante ou usado, avisos, permissões e um grupo por assistente com o switch Acompanhar, perfis do Claude, hooks e limite diário do Gemini), GitHub (conta, repositórios e de quanto em quanto tempo verificar, alertas e onde avisar), Spotify (conta, app do Spotify e tocar neste computador; depois de conectar, o app do Spotify vai para o fim) e Agenda (Google Agenda e aviso antes da reunião); não há janela de preferências separada. O botão ao lado dela abre o menu de energia (suspender, encerrar sessão, reiniciar e desligar). Durante uma gravação de tela, o cabeçalho mostra Parar gravação. Em Configurações › Abas dá para ocultar cada aba e mudar a ordem delas arrastando pela alça (ou com ↑ ↓ na alça focada); a ilha abre na primeira aba visível. Se todas forem ocultadas, a primeira continua visível.

<p align="center"><img src="docs/pt-BR/settings.png" alt="Configurações dentro da ilha: barra lateral com seções e a seção Geral aberta" width="640"></p>

### Idioma e hora

O Frodo fala inglês, português, espanhol, japonês, alemão, francês e coreano. Em Automático (o padrão), ele usa o idioma do computador, ou inglês se não fala esse idioma. Para trocar, abra Configurações › Geral › Idioma; vale na hora, sem sair da sessão. Wi-Fi, Bluetooth, som e calendário são controles do GNOME: dentro da ilha eles acompanham o idioma do Frodo, e fora dela continuam no do computador. Janelas que o próprio GNOME abre, como a que pede a senha do Wi-Fi, não mudam.

Ninguém fluente em japonês, alemão, francês ou coreano revisou essas quatro traduções. Se algo soar errado, o texto fica em `src/shared/i18n/` (`ja.ts`, `de.ts`, `fr.ts` e `ko.ts`), e o [guia de desenvolvimento](CONTRIBUTING.pt-BR.md#traduções) mostra como corrigir.

A hora segue o formato de 12 ou 24 horas escolhido em Data e hora, nas Configurações do GNOME, em qualquer idioma.

## GitHub

A aba GitHub lê os seus pull requests abertos e as revisões pedidas diretamente a você pela API GraphQL do GitHub, com o token que o GitHub CLI já guardou no chaveiro do GNOME (`gh auth login`); sem chaveiro, ele lê o `~/.config/gh/hosts.yml`. Sem login, a aba oferece Entrar pelo terminal, que abre `gh auth login --web`, e confere o login de novo cada vez que você a abre. Em Configurações › GitHub dá para trocar para um token pessoal (só leitura de PRs e checks), salvo no chaveiro e nunca no GSettings. A busca roda a cada 2, 5, 10 ou 15 min (padrão 5), de 20 em 20 PRs, sem lançar processo; "Todos os meus" busca em qualquer repositório e "Só estes" limita a uma lista `dono/repositório`.

Cada PR ganha um tipo, listado nesta ordem (PR que espera a sua revisão conta sempre como Revisão pedida a você, mesmo com conflito): Conflito (o merge não sai sozinho; mostra quantos commits a base recebeu e o comando de rebase para copiar), Alterações pedidas (com o texto da revisão), CI falhou (com os checks), Revisão pedida a você e Pronto para merge. PR seu que só espera revisão ou checks rodando fica de fora. O botão principal abre o PR no navegador (no CI, a aba de checks; na revisão, os arquivos). Pedido de revisão feito só ao seu time não aparece.

Um alerta sai quando um PR entra num tipo ligado em "Alertar quando" (conflito, alterações pedidas, CI e revisão): na pílula, por 5 segundos, com o botão Ver, que abre a aba no PR; na aba Notificações, sem banner, até você abrir ou dispensar; e no contador vermelho do cabeçalho. Cada um desses três tem o seu switch em "Onde avisar". O primeiro ciclo ao entrar na sessão, ao trocar de conta ou de repositórios só registra o que já existe, sem avisar. Dá para silenciar um PR pelo detalhe dele.

<p align="center"><img src="docs/pt-BR/settings-github.png" alt="Configurações › GitHub: conta, como conecta, repositórios, alertas e onde avisar" width="640"></p>

## Spotify

A aba Spotify fala com a Web API do Spotify pela sua própria conta e exige Spotify Premium (o Spotify só deixa controlar o player com Premium). Ela pesquisa músicas, artistas, álbuns e playlists (10 por vez, com "Mais resultados"), lista Suas playlists e as Músicas curtidas, toca qualquer resultado e mostra Tocando agora (capa, progresso, aleatório, repetir e volume) e Tocando em, para passar a música para outro dispositivo. O Spotify só entrega a lista de faixas das suas playlists e das colaborativas; as de outras pessoas tocam inteiras. A lista de cada playlist mostra as 50 primeiras faixas (ao tocar, ela vai até o fim), e Músicas curtidas toca as 50 mais recentes. Enquanto o player do frodo está ligado, ele aparece no sistema como player MPRIS ("frodo (Spotify)"): as teclas de mídia do teclado e o controle de mídia do GNOME tocam, pausam e trocam a faixa.

Para conectar, o Spotify pede um app seu no [painel de desenvolvedor](https://developer.spotify.com/dashboard), em modo de desenvolvimento (até 5 usuários, todos com Premium):

1. Crie um app e marque Web API.
2. Em Redirect URIs, cadastre `http://127.0.0.1:43117/callback`.
3. Copie o Client ID, cole em Configurações › Spotify › App do Spotify e clique em Salvar. Depois, Conta › Conectar.

O login usa OAuth com PKCE: o frodo abre o navegador e escuta só em `127.0.0.1:43117` enquanto o login está aberto (até 5 min). O token de renovação fica no chaveiro do GNOME (nunca no GSettings ou em arquivo do frodo) e é apagado em Desconectar ou ao trocar o Client ID. Com a ilha fechada, a API só é chamada enquanto o player do frodo está ligado; nesse caso, ou com a aba à vista, o player é lido a cada 5 s.

Para tocar neste computador, o frodo usa o [Spotify Soloist](https://developer.spotify.com/documentation/soloist), o cliente oficial do Spotify sem janela (uns 30 MB parado e 50 MB tocando). Clientes não oficiais como librespot, go-librespot e spotifyd não servem: o Spotify recusa a chave de áudio deles em contas novas. Em Configurações › Spotify › Tocar neste computador:

1. **Instalar** baixa o Soloist do servidor do Spotify (`soloist-builds.spotifycdn.com`) para `~/.local/share/frodo/bin/` (com `soloist` no `PATH`, usa esse). O binário nunca vai no pacote da extensão.
2. **Chave do Soloist:** crie em [developer.spotify.com/dashboard/soloist](https://developer.spotify.com/dashboard/soloist) com a conta Premium, cole e salve. O frodo grava com `soloist setup-api-key` pela entrada padrão, em `~/.local/share/frodo/soloist/`.
3. **Parear**, uma vez: o frodo liga o Soloist e você escolhe "frodo" nos dispositivos do app do Spotify (celular ou computador, na mesma rede). Depois disso o login fica salvo.

O Soloist liga quando você dá play sem nada tocando ou escolhe "Este computador (frodo)" em Tocando em, e desliga no Remover, ao desconectar, ao desligar a extensão e depois de 5, 15, 30 ou 60 min parado. Cada versão dele expira em 90 dias; depois disso o player não liga até você tocar em **Atualizar**, no mesmo lugar do Instalar. O frodo nunca baixa o Soloist sem esse clique. Duas quedas em um minuto viram erro, sem religar em laço. Com o frodo tocando, os controles vão direto ao Soloist pela máquina (o som muda em menos de 0,3 s); em outros dispositivos, pela Web API.

## Estados da pílula

<p align="center"><img src="docs/pt-BR/pill-idle.png" alt="Pílula em repouso com hora, data, notificações, rede e bateria"></p>

Fechada, a pílula mostra hora, data, notificações, rede e bateria. Em Configurações › Pílula dá para escolher o modo (Mínimo, só o relógio; Compacto, tudo junto; Rotativo, com bateria, RAM e as cotas de IA revezando num espaço a cada poucos segundos), a ordem dos itens (arrastando o chip pela alça, ou com ← → na alça focada) e quais entram, com uma prévia da pílula de verdade no topo. Os ícones do sistema podem entrar separados (Bluetooth, Som, Microfone, Não perturbe e Bateria, os mesmos da barra superior, que só aparecem quando o GNOME os mostra; "Mostrar porcentagem da bateria" em Configurações › Pílula liga a porcentagem nativa do GNOME; o item RAM mostra o ícone de memória com o valor, e "RAM em porcentagem", que só aparece com o item RAM na pílula, troca `9,8 GB` por `61%`) e o resto fica em "Outros ícones do sistema", sem repetir rede e bateria. Codex · 5 h, Codex · semana e Gemini · hoje entram com um anel na cor do assistente, e a cota alta ou crítica muda a cor do anel e do número; itens de um assistente desligado em Configurações › IA somem. O item GitHub mostra o ícone de PR com o número de alertas (some quando não há). O item Mídia tocando mostra a capa do que toca no Spotify, no YouTube Music ou em outro player MPRIS, ou no player do frodo da aba Spotify (lido da Web API a cada 5 s enquanto ele está ligado), com os cantos arredondados, e some quando nada toca; "Mídia tocando", em Configurações › Pílula (só aparece com esse item na pílula), escolhe Capa, Capa e música (padrão) ou Capa e álbum. Há também "Ícones de extensões": os indicadores que outras extensões põem na barra superior (AppIndicator, monitores de recurso e afins) aparecem na pílula, só para ver; clicar continua abrindo a ilha. Quando algo acontece, ela troca para uma atividade por no máximo 5 segundos e volta ao repouso; a mesma atividade só reaparece quando muda (gravação nova, outra faixa, música retomada). A IA trabalhando (Claude Code, Codex e Gemini CLI, com o repo e o arquivo ou comando do passo) segue "Atividade da IA" em Configurações › Pílula: Ao mudar (padrão) mostra cada passo novo por 3 segundos e ignora as trocas da mesma sessão nos 10 segundos seguintes, para não piscar; Sempre deixa a sessão com o evento mais recente na pílula enquanto trabalha; Nunca não mostra. Pedido de permissão e sessão esperando aparecem em qualquer modo. O modo Compacto começa com o anel da sessão do Claude (porcentagem da cota de 5 h, ou da semana, de hoje, conforme o item, sempre com o período no texto), antes de hora, data, notificações, rede e bateria; quem já mudou a lista mantém a sua. Abrir a ilha dá como vistas as atividades em andamento. Com mais de uma ao mesmo tempo, vale esta ordem de prioridade, e a que foi interrompida volta depois com o tempo inteiro (5 segundos; 3 para a IA trabalhando). Quando há outros estados na fila, o que aparece ganha um chip `+N` com quantos faltam:

1. Notificação recebida (qualquer uma que não seja crítica), por 5 segundos cada. Vira um card com o avatar arredondado, o app, o título, o corpo e um X no canto, que tira a notificação da pílula e passa para a próxima da fila (ela continua na aba Notificações). Notificações que chegam com a tela bloqueada aparecem na pílula ao desbloquear. Quando a RAM passa de 90% em uso, o Frodo manda a notificação "Memória alta" (de novo só depois de cair abaixo de 80%). A bateria avisa "Bateria fraca" em 20%, "Bateria crítica" em 10% (só uma vez cada até carregar de novo) e "Bateria carregada" ao completar (de novo só depois de tirar da tomada). Quando uma sessão do Claude Code, Codex ou Gemini CLI termina a resposta, sai "Pronto" com o ícone e o nome do assistente e o repo (desliga em Configurações › IA › Avisos, "Avisar quando terminar"). Quando uma cota (Claude 5 h e semana, Codex 5 h e semana, Gemini dia) sobe de nível, no mesmo momento em que muda de cor na pílula, sai "Cota em N%" com o uso daquela hora, uma vez por nível e com o ícone do assistente, e "Cota renovada" quando ela volta ao normal ("Avisar cota alta", no mesmo lugar). Codex e Gemini sobem em 80% e 95%; o Claude segue a própria regra da pílula, que fica crítica a partir de 90% ou antes, quando o ritmo vai esgotar a janela.
2. Volume alterado, por 1,5 segundo, no mesmo nível da notificação.
3. Gravação de tela, com o tempo e o botão Parar (o cabeçalho da ilha também tem Parar gravação).
4. Pedido de permissão do Claude Code ou do Codex, com o comando (até 120 caracteres, em até quatro linhas), o nome do arquivo ou o endereço, a ferramenta, o repositório e os botões Negar e Permitir uma vez (o mais antigo, se houver vários). Ele fica na pílula até ser decidido, sem sumir depois de 5 segundos. Com "Permitir e negar pela pílula" desligado em Configurações › IA › Permissões, o pedido fica só no terminal, na hora, e a pílula mostra a sessão esperando.
5. Sessão esperando permissão sem pedido aberto pela ilha (sempre o caso do Gemini CLI), com "Aguardando você", o passo quando há, e o botão Abrir.
6. Confirmação da decisão ("Permitido uma vez" ou "Negado"), por 4 segundos, só quando nenhum outro pedido está esperando. Vale para a decisão tomada na pílula, na aba IA ou pelo atalho; decidida com a ilha aberta, o resto dos 4 segundos aparece ao fechar.
7. Algo falhou (veja abaixo), por 5 segundos ao começar.
8. Reunião em breve, com a contagem regressiva e o botão Entrar quando o evento tem link do Google Meet (lido do Evolution Data Server); sem link, o botão Abrir leva ao Calendário.
9. Alerta do GitHub ("frodo#42 está com conflito"), por 5 segundos, com o botão Ver; vários no mesmo ciclo mostram o mais importante e "mais N PRs". A borda e o círculo do ícone seguem o tipo: vermelho para conflito e CI, âmbar para alterações pedidas, azul para revisão.
10. Música tocando (num player MPRIS ou no player do frodo da aba Spotify), com capa redonda, título e botão de pausa.
11. Sessão de IA trabalhando, com o repo, o passo (arquivo ou comando) e o tempo, conforme "Atividade da IA" (Ao mudar, Sempre ou Nunca).

### Algo falhou

Quatro fontes, da mais grave à menos: GitHub desconectado (token recusado, com o GitHub ativado; sem ter feito `gh auth login` não conta; some sozinha na busca seguinte depois de um novo login), Wi-Fi não conectou (o NetworkManager falhou ao conectar, com o motivo; Wi-Fi desligado por você não conta), Hook do Claude ausente (Claude ativo, `~/.claude` existe e o hook não está instalado) e Agenda sem sincronizar (conta do GNOME Contas Online pedindo atenção). A falha aparece primeiro por 5 segundos na posição de prioridade e depois passa a ocupar o lugar do repouso, com a hora, até a condição acabar; assim uma falha antiga não esconde a reunião. Vermelho para GitHub e Wi-Fi, âmbar para hook e agenda. Clicar abre o destino: aba GitHub, aba IA, aba Geral com o painel de Wi-Fi aberto ou aba Calendário.

Cada destino mostra um aviso no topo com a explicação, a ação que resolve e, depois de resolvido, uma linha verde por alguns segundos: GitHub (Reconectar conta, que no modo `gh` abre um terminal com `gh auth login --web` e no modo token abre Configurações › GitHub), IA (Instalar hook, que também existe em Configurações › IA › Claude Code), Wi-Fi (Digitar a senha de novo e Esquecer a rede, com confirmação, acima da lista nativa) e Calendário (Entrar de novo, que abre as Contas online do GNOME).

### Atalhos do pedido de permissão

Com um pedido de permissão na pílula, Super+Shift+Y permite uma vez e Super+Shift+N nega. Durante a espiada da hora em tela cheia o pedido não está na tela, e os atalhos não fazem nada. Dá para trocar os dois em Configurações › Geral › Atalhos (chaves GSettings `allow-shortcut` e `deny-shortcut`). Logo depois que a ilha abre pelo hover, o botão Permitir uma vez fica travado por 600 ms para um clique sem querer não liberar a ferramenta. Na aba IA, Permitir uma vez e Negar também travam por 600 ms quando um pedido aparece ou muda de lugar na lista. Na pílula, os dois travam por 600 ms quando o pedido aparece, troca ou volta a ficar à vista (ao fechar a ilha, por exemplo) e quando o chip `+N` entra ou sai; os atalhos não têm essa trava.

| Notificação                                                                   | Pedido de permissão                                                                  | Sessão trabalhando                                                              | Alerta do GitHub                                                          |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| <img src="docs/pt-BR/pill-notification.png" alt="Pílula com uma notificação"> | <img src="docs/pt-BR/pill-permission.png" alt="Pílula com Negar e Permitir uma vez"> | <img src="docs/pt-BR/pill-claude.png" alt="Pílula com o passo atual do Claude"> | <img src="docs/pt-BR/pill-github.png" alt="Pílula com um PR em conflito"> |

Clicar na pílula durante uma notificação abre o app dela (passar o mouse não abre a ilha, para dar tempo de clicar); durante uma sessão de IA trabalhando, na aba IA. Sem atividade, ela abre na primeira aba visível (Geral, por padrão).

Em tela cheia (um vídeo, um jogo) a pílula e a lingueta somem; a pílula só volta para um pedido de permissão, a confirmação da decisão ou uma sessão de IA esperando aprovação (Claude Code, Codex e Gemini CLI). De tempos em tempos (padrão: a cada 10 min, no múltiplo do relógio) ela volta por alguns segundos (padrão: 10 s) só com a hora e uma barra que encolhe; intervalo, duração e o liga/desliga ficam em Configurações › Pílula › Tela cheia. Com a barra superior visível ou oculta, quando há uma janela maximizada ou encaixada na metade da tela visível no monitor, mesmo sem foco, a pílula vira a lingueta (passe o mouse ou clique nela para abrir a ilha) e volta por cima da janela enquanto mostra uma notificação, um pedido de permissão ou a confirmação da decisão; "Sempre à mostra", em Configurações › Pílula, mantém a pílula no lugar e dispensa a lingueta. Super+Shift+P alterna entre pílula e lingueta na hora e mostra o modo novo no aviso do GNOME (troca em Configurações › Geral › Atalhos, chave `pill-mode-shortcut`). A ilha desliga o scanout direto do compositor, como o GNOME faz com banners e OSD, para a pílula e a dock não piscarem sobre o app.

### Teclado

Com a ilha aberta por atalho ou clique, Tab, Shift+Tab e as setas andam pelos controles, Enter aciona e Esc fecha. O controle em foco ganha um anel, e a página rola até ele. Enquanto o foco está num controle, "Recolher sozinha quando o mouse sai" não fecha a ilha. Ao trocar um atalho em Configurações › Geral, o primeiro Esc só cancela a troca.

## Posição

Em Configurações › Tela e posição, a grade 3×3 põe a ilha no topo ou embaixo (à esquerda, ao centro ou à direita) ou no meio de uma das laterais; o centro da tela fica de fora. No meio da lateral, a pílula fica vertical, com os itens empilhados, e a ilha abre centrada nela. A lingueta (com janela maximizada ou em tela cheia) sai da mesma borda em que a pílula está: do topo, de baixo ou da lateral. A ilha aberta ocupa no máximo 75% da altura da área útil e rola o resto; o cabeçalho e a barra lateral das configurações ficam parados enquanto o conteúdo rola. A ilha sempre flutua dentro da área útil do monitor: no topo, logo abaixo da barra superior (ou colada no topo, com a barra oculta); embaixo, acima da dock, abrindo para cima. Nos cantos ela encosta na borda da tela; ao centro, fica a 6 px dela.

## Fundo

Em Configurações › Tela e posição, "Fundo" escolhe o estilo da pílula, da lingueta e da ilha: Sólido (preto, o padrão), Fosco ou Translúcido. Nos dois últimos o fundo fica translúcido e o que está atrás aparece desfocado: papel de parede e janelas, com os cantos arredondados da forma. Nos dois, os blocos e controles de dentro da ilha também ficam translúcidos; o Fosco desfoca mais e o Translúcido deixa ver mais do que está atrás. Com alto contraste ligado no GNOME, a ilha fica sólida. O desfoque é do próprio Frodo e não depende do Blur my Shell.

## Animações

As trocas de estado seguem a Dynamic Island do iPhone. A pílula muda de tamanho com mola e troca o conteúdo com fade cruzado; volume, passo do Claude e timers mudam no lugar, sem piscar. Ao abrir, a forma cresce a partir da pílula e o conteúdo aparece dentro dela no mesmo frame, com fade curto e zoom leve; ao fechar, o conteúdo desfoca e a forma volta para a pílula. As abas, as configurações e os submenus de Wi-Fi, Bluetooth e áudio deslizam para o lado, assim como a troca de IA, de período e de filtro na aba IA; a seção das configurações entra de cima ou de baixo, o marcador da aba e dos seletores segmentados e a altura da ilha acompanham, os acordeões e os detalhes de uma sessão abrem e fecham acompanhando o conteúdo que chega depois e as notificações dispensadas saem deslizando. As alturas animadas andam em pixels inteiros, para o conteúdo ao lado não tremer. Enquanto a aba Desempenho, o consumo da aba IA, os PRs do GitHub e as playlists do Spotify carregam, um esqueleto (linhas pulsando) ocupa o lugar com a mesma altura, e a ilha aberta não salta quando os dados chegam. Dentro da ilha aberta nada quica: tudo desacelera até parar, sem passar do alvo; só a pílula usa mola. Hover e clique trocam de cor com transição curta.

Com o Movimento reduzido ligado (Configurações do GNOME › Acessibilidade › Visão), a pílula, a ilha e os menus dela trocam na hora, sem reiniciar; só a transição curta de cor no hover e no clique continua. Com as animações do GNOME desligadas (`gsettings set org.gnome.desktop.interface enable-animations false`), a cor também troca na hora.

## Licença e créditos

Frodo é distribuído sob a **GPL-2.0-or-later**: versão 2 da GPL (`LICENSE`) ou, à sua escolha, qualquer versão posterior. É a mesma licença do GNOME Shell.

A lógica da aba do Claude (leitura das credenciais do Claude Code, renovação do token, janelas de uso, uso extra, ritmo e projeção, plano da assinatura e perfis) foi portada para TypeScript a partir do [Claude Code Usage Monitor](https://github.com/dvdstelt/ClaudeCodeUsage), de Dennis van der Stelt, GPL-2.0-or-later. O crédito vai no pacote em [`CREDITS.md`](CREDITS.md).

Ícones: [Phosphor Icons](https://phosphoricons.com) (MIT). As logos do Claude, do Codex, do Google e do Spotify são marcas dos donos e ficam fora do pacote da extensão, no [pacote de logos](#logos). Detalhes em `../shared/icons/README.md`.
