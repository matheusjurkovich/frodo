# Frodo para Linux

Versão GNOME Shell do [Frodo](../README.md). Dynamic island leve para GNOME Shell 50. A pílula mostra hora, bateria, RAM e uso do Claude Code, Codex e Gemini CLI e muda conforme o que acontece no sistema; ao abrir, vira uma ilha com nove abas, uma delas com os pull requests do GitHub que precisam de você e outra com o Spotify.

Roda dentro do próprio gnome-shell (sem processo extra). Escrita em TypeScript e compilada para JavaScript.

<p align="center"><img src="docs/demo.gif" alt="Pílula recebendo uma notificação e mostrando o Claude trabalhando; depois a ilha abre e passa pelas abas" width="720"></p>

- [Abas](#abas)
- [GitHub](#github) e [Spotify](#spotify)
- [Estados da pílula](#estados-da-pílula)
- [Posição](#posição), [Fundo](#fundo) e [Animações](#animações)
- [Instalação](#instalação)
- [Sessões do Claude Code](#sessões-do-claude-code), [Codex e Gemini CLI](#codex-e-gemini-cli)
- [Scripts](#scripts), [Imagens](#imagens) e [Estrutura](#estrutura)

## Abas

| Aba               | O que mostra                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Geral             | Controles do Quick Settings nativo (emprestados enquanto a aba está aberta): Wi-Fi, Bluetooth, modo de energia e não perturbe, com modo avião, luz noturna e estilo escuro recolhidos em Mais ajustes, ao lado de som, microfone e brilho com o dispositivo de cada um; embaixo, o player numa linha (capa, faixa, progresso e controles, só quando algo toca), atalhos e programas abertos (com janela e, em "Em segundo plano", os da bandeja e do portal; o x no canto fecha) |
| Calendário        | Grade do mês e lista de eventos do calendário nativo                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Áreas de trabalho | Uma miniatura por área de trabalho, com as janelas abertas; clicar ativa a área, e há o card Nova área                                                                                                                                                                                                                                                                                                                                                                           |
| IA                | Claude Code, Codex e Gemini CLI. Em Todos, a lista única de sessões e, embaixo, uma faixa com as duas cotas de cada assistente, que abre os detalhes dele; em cada um, limites, consumo de tokens e as sessões dele. A cota do Gemini é estimada pelos pedidos do dia, porque o CLI não a informa. O contador âmbar no cabeçalho diz quantas sessões esperam você                                                                                                                |
| Notificações      | Lista de notificações (clicar abre o app dela), não perturbe e limpar tudo                                                                                                                                                                                                                                                                                                                                                                                                       |
| Desempenho        | CPU, memória, GPU e disco, com histórico de 60 s (sem leitura de GPU, como na NVIDIA proprietária, o card dela some); os 5 processos que mais gastam, ordenáveis por CPU, RAM ou GPU (por GPU, só quem está usando), com botão para encerrar (pede confirmação; processos de outro usuário ou essenciais à sessão têm cadeado). Só lê `/proc` com a aba aberta                                                                                                                   |
| Mixer             | Volume e silenciar de cada app com som aberto (mais Sons do sistema), a saída e o microfone com troca de dispositivo e os apps usando o microfone, cada um com Silenciar/Ativar                                                                                                                                                                                                                                                                                                  |
| GitHub            | Seus pull requests abertos que precisam de algo (conflito, alterações pedidas, CI falhando, pronto para merge) e as revisões pedidas a você, numa coluna só, com filtros, detalhe de cada PR, checks, a conta no rodapé e o contador de alertas no cabeçalho. Veja [GitHub](#github)                                                                                                                                                                                             |
| Spotify           | Pesquisa de músicas, artistas, álbuns e playlists, Suas playlists e Músicas curtidas, Tocando agora com controles e volume, Tocando em para trocar o dispositivo e a conta no rodapé. Toca neste computador pelo Spotify Soloist. Veja [Spotify](#spotify)                                                                                                                                                                                                                       |

A ordem padrão é Geral, Spotify, IA, GitHub, Notificações e Calendário; Áreas de trabalho, Mixer ("Volume" no cabeçalho) e Desempenho vêm desligadas, porque o GNOME já cobre o básico delas, e ligam em Configurações › Abas. Com até 5 abas visíveis, todas mostram o nome no cabeçalho; com mais, só a selecionada, e as outras ficam só com o ícone (e o contador, quando há).

<table>
  <tr>
    <td width="50%"><img src="docs/geral.png" alt="Aba Geral: Wi-Fi, modo de energia, não perturbe, Mais ajustes, volume, microfone, o player tocando e atalhos"><br><sub>Geral</sub></td>
    <td width="50%"><img src="docs/calendario.png" alt="Aba Calendário: grade do mês e eventos de hoje"><br><sub>Calendário</sub></td>
  </tr>
  <tr>
    <td><img src="docs/ia.png" alt="Aba IA: cards do Claude, Codex e Gemini e a lista de sessões"><br><sub>IA</sub></td>
    <td><img src="docs/notificacoes.png" alt="Aba Notificações com três notificações"><br><sub>Notificações</sub></td>
  </tr>
  <tr>
    <td><img src="docs/desempenho.png" alt="Aba Desempenho: CPU, memória, GPU, disco e processos"><br><sub>Desempenho</sub></td>
    <td><img src="docs/areas.png" alt="Aba Áreas de trabalho com duas áreas e o card Nova área"><br><sub>Áreas de trabalho</sub></td>
  </tr>
  <tr>
    <td><img src="docs/github.png" alt="Aba GitHub: filtros, PRs com conflito, alterações pedidas, CI falhando, revisões e pronto para merge"><br><sub>GitHub</sub></td>
    <td><img src="docs/github-conflito.png" alt="Aba GitHub com um PR em conflito aberto: comando de rebase, checks e botões"><br><sub>GitHub · PR em conflito</sub></td>
  </tr>
</table>

A engrenagem do cabeçalho abre as configurações, todas dentro da ilha, numa barra lateral com oito seções: Geral (comportamento e atalhos), Tela e posição (grade 3×3, monitores, fundo e barra superior), Pílula, Abas, IA (intervalo de atualização, restante ou usado, avisos, permissões e um grupo por assistente com o switch Acompanhar, perfis do Claude, hooks e limite diário do Gemini), GitHub (conta, repositórios e de quanto em quanto tempo verificar, alertas e onde avisar), Spotify (conta, app do Spotify e tocar neste computador; depois de conectar, o app do Spotify vai para o fim) e Agenda (Google Agenda e aviso antes da reunião); não há janela de preferências separada. O botão ao lado dela abre o menu de energia (suspender, encerrar sessão, reiniciar e desligar). Durante uma gravação de tela, o cabeçalho mostra Parar gravação. Em Configurações › Abas dá para ocultar cada aba e mudar a ordem delas arrastando pela alça (ou com ↑ ↓ na alça focada); a ilha abre na primeira aba visível. Se todas forem ocultadas, a primeira continua visível.

<p align="center"><img src="docs/configuracoes.png" alt="Configurações dentro da ilha: barra lateral com seções e a seção Geral aberta" width="640"></p>

## GitHub

A aba GitHub lê os seus pull requests abertos e as revisões pedidas diretamente a você pela API GraphQL do GitHub, com o token que o GitHub CLI já guardou no chaveiro do GNOME (`gh auth login`); sem chaveiro, ele lê o `~/.config/gh/hosts.yml`. Sem login, a aba oferece Entrar pelo terminal, que abre `gh auth login --web`, e confere o login de novo cada vez que você a abre. Em Configurações › GitHub dá para trocar para um token pessoal (só leitura de PRs e checks), salvo no chaveiro e nunca no GSettings. A busca roda a cada 2, 5, 10 ou 15 min (padrão 5), de 20 em 20 PRs, sem lançar processo; "Todos os meus" busca em qualquer repositório e "Só estes" limita a uma lista `dono/repositório`.

Cada PR ganha um tipo, nesta ordem: Conflito (o merge não sai sozinho; mostra quantos commits a base recebeu e o comando de rebase para copiar), Alterações pedidas (com o texto da revisão), CI falhou (com os checks), Revisão pedida a você e Pronto para merge. PR seu que só espera revisão ou checks rodando fica de fora. O botão principal abre o PR no navegador (no CI, a aba de checks; na revisão, os arquivos). Pedido de revisão feito só ao seu time não aparece.

Um alerta sai quando um PR entra num tipo ligado em "Alertar quando" (conflito, alterações pedidas, CI e revisão): na pílula, por 5 segundos, com o botão Ver, que abre a aba no PR; na aba Notificações, sem banner, até você abrir ou dispensar; e no contador vermelho do cabeçalho. Cada um desses três tem o seu switch em "Onde avisar". O primeiro ciclo ao entrar na sessão, ao trocar de conta ou de repositórios só registra o que já existe, sem avisar. Dá para silenciar um PR pelo detalhe dele.

<p align="center"><img src="docs/configuracoes-github.png" alt="Configurações › GitHub: conta, como conecta, repositórios, alertas e onde avisar" width="640"></p>

## Spotify

A aba Spotify fala com a Web API do Spotify pela sua própria conta e exige Spotify Premium (o Spotify só deixa controlar o player com Premium). Ela pesquisa músicas, artistas, álbuns e playlists (10 por vez, com "Mais resultados"), lista Suas playlists e as Músicas curtidas, toca qualquer resultado e mostra Tocando agora (capa, progresso, aleatório, repetir e volume) e Tocando em, para passar a música para outro dispositivo. O Spotify só entrega a lista de faixas das suas playlists e das colaborativas; as de outras pessoas tocam inteiras. A lista de cada playlist mostra as 50 primeiras faixas (ao tocar, ela vai até o fim), e Músicas curtidas toca as 50 mais recentes. Enquanto o player do frodo está ligado, ele aparece no sistema como player MPRIS ("frodo (Spotify)"): as teclas de mídia do teclado e o controle de mídia do GNOME tocam, pausam e trocam a faixa.

Para conectar, o Spotify pede um app seu no [painel de desenvolvedor](https://developer.spotify.com/dashboard), em modo de desenvolvimento (até 5 usuários, todos com Premium):

1. Crie um app e marque Web API.
2. Em Redirect URIs, cadastre `http://127.0.0.1:43117/callback`.
3. Copie o Client ID e cole em Configurações › Spotify › App do Spotify. Depois, Conta › Conectar.

O login usa OAuth com PKCE: o frodo abre o navegador e escuta só em `127.0.0.1:43117` enquanto o login está aberto (até 5 min). O token de renovação fica no chaveiro do GNOME (nunca no GSettings ou em arquivo do frodo) e é apagado em Desconectar ou ao trocar o Client ID. Nenhuma chamada à API acontece com a ilha fechada; com a aba à vista, o player é lido a cada 5 s.

Para tocar neste computador, o frodo usa o [Spotify Soloist](https://developer.spotify.com/documentation/soloist), o cliente oficial do Spotify sem janela (uns 30 MB parado e 50 MB tocando). Clientes não oficiais como librespot, go-librespot e spotifyd não servem: o Spotify recusa a chave de áudio deles em contas novas. Em Configurações › Spotify › Tocar neste computador:

1. **Instalar** baixa o Soloist do servidor do Spotify (`soloist-builds.spotifycdn.com`) para `~/.local/share/frodo/bin/` (com `soloist` no `PATH`, usa esse). O binário nunca vai no pacote da extensão.
2. **Chave do Soloist:** crie em [developer.spotify.com/dashboard/soloist](https://developer.spotify.com/dashboard/soloist) com a conta Premium, cole e salve. O frodo grava com `soloist setup-api-key` pela entrada padrão, em `~/.local/share/frodo/soloist/`.
3. **Parear**, uma vez: o frodo liga o Soloist e você escolhe "frodo" nos dispositivos do app do Spotify (celular ou computador, na mesma rede). Depois disso o login fica salvo.

O Soloist liga quando você dá play sem nada tocando ou escolhe "Este computador (frodo)" em Tocando em, e desliga no Remover, ao desconectar, ao desligar a extensão e depois de 5, 15, 30 ou 60 min parado. Cada versão dele expira em 90 dias: faltando uma semana, o próximo play baixa a nova antes de ligar. Duas quedas em um minuto viram erro, sem religar em laço. Com o frodo tocando, os controles vão direto ao Soloist pela máquina (o som muda em menos de 0,3 s); em outros dispositivos, pela Web API.

## Estados da pílula

<p align="center"><img src="docs/pilula-repouso.png" alt="Pílula em repouso com hora, data, notificações, rede e bateria"></p>

Fechada, a pílula mostra hora, data, notificações, rede e bateria. Em Configurações › Pílula dá para escolher o modo (Mínimo, só o relógio; Compacto, tudo junto; Rotativo, com bateria, RAM e as cotas de IA revezando num espaço a cada poucos segundos), a ordem dos itens (arrastando o chip pela alça, ou com ← → na alça focada) e quais entram, com uma prévia da pílula de verdade no topo. Os ícones do sistema podem entrar separados (Bluetooth, Som, Microfone, Não perturbe e Bateria, os mesmos da barra superior, que só aparecem quando o GNOME os mostra; "Mostrar porcentagem da bateria" em Configurações › Pílula liga a porcentagem nativa do GNOME; o item RAM mostra o ícone de memória com o valor, e "RAM em porcentagem", que só aparece com o item RAM na pílula, troca `9,8 GB` por `61%`) e o resto fica em "Outros ícones do sistema", sem repetir rede e bateria. Codex · 5 h, Codex · semana e Gemini · hoje entram com um anel na cor do assistente, e a cota alta ou crítica muda a cor do anel e do número; itens de um assistente desligado em Configurações › IA somem. O item GitHub mostra o ícone de PR com o número de alertas (some quando não há). O item Mídia tocando mostra a capa do que toca no Spotify, no YouTube Music ou em outro player MPRIS, ou no player do frodo da aba Spotify (lido da Web API a cada 5 s enquanto ele está ligado), com os cantos arredondados, e some quando nada toca; "Mídia tocando", em Configurações › Pílula, escolhe Capa, Capa e música (padrão) ou Capa e álbum. Há também "Ícones de extensões": os indicadores que outras extensões põem na barra superior (AppIndicator, monitores de recurso e afins) aparecem na pílula, só para ver; clicar continua abrindo a ilha. Quando algo acontece, ela troca para uma atividade por no máximo 5 segundos e volta ao repouso; a mesma atividade só reaparece quando muda (gravação nova, outra faixa, música retomada). A IA trabalhando (Claude Code, Codex e Gemini CLI, com o repo e o arquivo ou comando do passo) segue "Atividade da IA" em Configurações › Pílula: Ao mudar (padrão) mostra cada passo novo por 3 segundos e ignora as trocas da mesma sessão nos 10 segundos seguintes, para não piscar; Sempre deixa a sessão com o evento mais recente na pílula enquanto trabalha; Nunca não mostra. Pedido de permissão e sessão esperando aparecem em qualquer modo. O modo Compacto começa com o anel da sessão do Claude (porcentagem da cota de 5 h, ou da semana, de hoje, conforme o item, sempre com o período no texto), antes de hora, data, notificações, rede e bateria; quem já mudou a lista mantém a sua. Abrir a ilha dá como vistas as atividades em andamento. Com mais de uma ao mesmo tempo, vale esta ordem de prioridade, e a que foi interrompida volta depois com o tempo inteiro (5 segundos; 3 para a IA trabalhando). Quando há outros estados na fila, o que aparece ganha um chip `+N` com quantos faltam:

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

Com um pedido de permissão na pílula, Super+Shift+Y permite uma vez e Super+Shift+N nega. Durante a espiada da hora em tela cheia o pedido não está na tela, e os atalhos não fazem nada. Dá para trocar os dois em Configurações › Geral › Atalhos (chaves GSettings `allow-shortcut` e `deny-shortcut`). Logo depois que a ilha abre pelo hover, o botão Permitir uma vez fica travado por 600 ms para um clique sem querer não liberar a ferramenta. Na aba IA, Permitir e Negar também travam por 600 ms quando um pedido aparece ou muda de lugar na lista. Na pílula, os dois travam por 600 ms quando o pedido aparece, troca ou volta a ficar à vista (ao fechar a ilha, por exemplo) e quando o chip `+N` entra ou sai; os atalhos não têm essa trava.

| Notificação                                                              | Pedido de permissão                                                             | Sessão trabalhando                                                          | Alerta do GitHub                                                      |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| <img src="docs/pilula-notificacao.png" alt="Pílula com uma notificação"> | <img src="docs/pilula-permissao.png" alt="Pílula com Negar e Permitir uma vez"> | <img src="docs/pilula-claude.png" alt="Pílula com o passo atual do Claude"> | <img src="docs/pilula-github.png" alt="Pílula com um PR em conflito"> |

Clicar na pílula durante uma notificação abre o app dela (passar o mouse não abre a ilha, para dar tempo de clicar); durante uma sessão de IA trabalhando, na aba IA. Sem atividade, ela abre na Geral.

Em tela cheia (um vídeo, um jogo) a pílula e a lingueta somem; a pílula só volta para um pedido de permissão, a confirmação da decisão ou uma sessão de IA esperando aprovação (Claude Code, Codex e Gemini CLI). De tempos em tempos (padrão: a cada 10 min, no múltiplo do relógio) ela volta por alguns segundos (padrão: 10 s) só com a hora e uma barra que encolhe; intervalo, duração e o liga/desliga ficam em Configurações › Pílula › Tela cheia. Com a barra superior visível ou oculta, quando há uma janela maximizada ou encaixada na metade da tela visível no monitor, mesmo sem foco, a pílula vira a lingueta (passe o mouse ou clique nela para abrir a ilha) e volta por cima da janela enquanto mostra uma notificação, um pedido de permissão ou a confirmação da decisão; "Sempre à mostra", em Configurações › Pílula, mantém a pílula no lugar e dispensa a lingueta. Super+Shift+P alterna entre pílula e lingueta na hora e mostra o modo novo no aviso do GNOME (troca em Configurações › Geral › Atalhos, chave `pill-mode-shortcut`). A ilha desliga o scanout direto do compositor, como o GNOME faz com banners e OSD, para a pílula e a dock não piscarem sobre o app.

### Teclado

Com a ilha aberta por atalho ou clique, Tab, Shift+Tab e as setas andam pelos controles, Enter aciona e Esc fecha. O controle em foco ganha um anel, e a página rola até ele. Enquanto o foco está num controle, "Recolher sozinha" não fecha a ilha. Ao trocar um atalho em Configurações › Geral, o primeiro Esc só cancela a troca.

## Posição

Em Configurações › Tela e posição, a grade 3×3 põe a ilha no topo ou embaixo (à esquerda, ao centro ou à direita) ou no meio de uma das laterais; o centro da tela fica de fora. No meio da lateral, a pílula fica vertical, com os itens empilhados, e a ilha abre centrada nela. A lingueta (com janela maximizada ou em tela cheia) sai da mesma borda em que a pílula está: do topo, de baixo ou da lateral. A ilha aberta ocupa no máximo 75% da altura da área útil e rola o resto; o cabeçalho e a barra lateral das configurações ficam parados enquanto o conteúdo rola. A ilha sempre flutua dentro da área útil do monitor: no topo, logo abaixo da barra superior (ou colada no topo, com a barra oculta); embaixo, acima da dock, abrindo para cima. Nos cantos ela encosta na borda da tela; ao centro, fica a 6 px dela.

## Fundo

Em Configurações › Tela e posição, "Fundo" escolhe o estilo da pílula, da lingueta e da ilha: Sólido (preto, o padrão), Fosco ou Translúcido. Nos dois últimos o fundo fica translúcido e o que está atrás aparece desfocado: papel de parede e janelas, com os cantos arredondados da forma. Nos dois, os blocos e controles de dentro da ilha também ficam translúcidos; o Fosco desfoca mais e o Translúcido deixa ver mais do que está atrás. Com alto contraste ligado no GNOME, a ilha fica sólida. O desfoque é do próprio Frodo e não depende do Blur my Shell.

## Animações

As trocas de estado seguem a Dynamic Island do iPhone. A pílula muda de tamanho com mola e troca o conteúdo com fade cruzado; volume, passo do Claude e timers mudam no lugar, sem piscar. Ao abrir, a forma cresce a partir da pílula e o conteúdo aparece dentro dela no mesmo frame, com fade curto e zoom leve; ao fechar, o conteúdo desfoca e a forma volta para a pílula. As abas, as configurações e os submenus de Wi-Fi, Bluetooth e áudio deslizam para o lado, assim como a troca de IA, de período e de filtro na aba IA; a seção das configurações entra de cima ou de baixo, o marcador da aba e dos seletores segmentados e a altura da ilha acompanham, os acordeões e os detalhes de uma sessão abrem e fecham acompanhando o conteúdo que chega depois e as notificações dispensadas saem deslizando. As alturas animadas andam em pixels inteiros, para o conteúdo ao lado não tremer. Enquanto a aba Desempenho, o consumo da aba IA, os PRs do GitHub e as playlists do Spotify carregam, um esqueleto (linhas pulsando) ocupa o lugar com a mesma altura, e a ilha aberta não salta quando os dados chegam. Dentro da ilha aberta nada quica: tudo desacelera até parar, sem passar do alvo; só a pílula usa mola. Hover e clique trocam de cor com transição curta. Com "Animações" desligada no GNOME, tudo troca na hora.

## Requisitos

- GNOME Shell 50 (Wayland)
- Node.js 20+ e npm (só para desenvolvimento)
- `gjs` e `glib-compile-schemas`

## Instalação

### Com um comando

```bash
curl -fsSL https://raw.githubusercontent.com/matheusjurkovich/frodo/master/linux/get.sh | sh
```

O `get.sh` baixa o zip da release `linux-v*` mais nova, instala com `gnome-extensions`, compila o schema e liga a extensão; não precisa clonar o repositório nem de Node. Rodar de novo atualiza. No Wayland, saia e entre na sessão para carregar. Se a extensão estiver instalada pelo `install.sh` (link para `dist/`), ele para sem mexer.

### Pela release

Baixe o `frodo-linux-<versão>.zip` da [página de releases](https://github.com/matheusjurkovich/frodo/releases) (tags `linux-v*`) e instale:

```bash
gnome-extensions install --force frodo-linux-<versão>.zip
```

O mesmo zip é o pacote para enviar ao [extensions.gnome.org](https://extensions.gnome.org/upload/): leva só o que roda, com o schema em XML e sem o compilado.

### Do código-fonte

```bash
cd linux
npm install
./install.sh
```

O `install.sh` compila para `dist/` e liga `dist/` em `~/.local/share/gnome-shell/extensions/frodo@matheusjurkovich.github.io`. No Wayland, saia e entre na sessão para o GNOME carregar o código novo, depois:

```bash
gnome-extensions enable frodo@matheusjurkovich.github.io
```

## Sessões do Claude Code

A aba IA mostra as sessões abertas do Claude Code a partir de um hook. A cada evento, `hooks/claude-session.sh` grava o último evento da sessão em `$XDG_RUNTIME_DIR/frodo/sessions/<session_id>.json`, junto com o pid do Claude (`$CLAUDE_PID`). A extensão acompanha essa pasta com `Gio.FileMonitor` e tira da lista a sessão que acabou (`SessionEnd`) ou cujo processo morreu. A linha expandida tem Abrir no terminal, que fica apagado com "Janela não encontrada" quando nenhuma janela aparece na cadeia de processos da sessão (dentro do tmux, por exemplo), e, nas ociosas, Tirar da lista, que não fecha a ilha. Sem sessões, a aba diz se falta instalar o hook do assistente mostrado ou se basta abri-lo no terminal.

Acrescente o bloco abaixo ao `~/.claude/settings.json`, junto com o que já houver em `hooks`. É o mesmo comando em todos os eventos.

<details>
<summary>Bloco <code>hooks</code> para o <code>settings.json</code></summary>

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

Cada perfil do Claude Code (`CLAUDE_CONFIG_DIR`, como `~/.claude-trabalho`) tem o próprio `settings.json` e precisa do mesmo bloco. Sem ele, as sessões daquele perfil não aparecem.

### Permitir pela ilha

No `PermissionRequest`, o hook cria `$XDG_RUNTIME_DIR/frodo/pending/<session_id>.<pedido>.json` e espera a resposta em `decisions/` com o mesmo nome. A pílula e a linha da sessão na aba IA (numa caixa âmbar com o comando inteiro, sem precisar expandir; ferramenta MCP aparece como `ação (servidor)`) mostram Negar e Permitir uma vez enquanto o processo do hook estiver vivo; o clique grava a decisão e o hook a devolve ao Claude Code (negar manda "Negado pela ilha do Frodo." e o Claude segue trabalhando). O Codex usa o mesmo protocolo (o hook recebe `codex` como argumento). O diálogo do próprio Claude Code continua valendo: respondido lá, o hook percebe pelo próximo evento da sessão e sai.

O hook só espera se a extensão estiver ligada com "Permitir e negar pela pílula" ativo (ela grava o pid do shell em `$XDG_RUNTIME_DIR/frodo/alive` e apaga o arquivo quando a opção é desligada); sem isso, o pedido segue só no diálogo, sem atraso. Ele espera até 590 s em sessões do Claude desktop (`CLAUDE_CODE_ENTRYPOINT=claude-desktop`) e 15 s nas demais. Passado esse tempo, ou no Gemini CLI, que não manda o pedido para a ilha, a linha da sessão mostra "Responda no terminal" com o passo. O `timeout` do `PermissionRequest` no `settings.json` precisa ficar ausente (padrão de 600 s) ou ser 600; com um valor menor, o Claude Code mata a espera antes do clique.

### Codex e Gemini CLI

Para o Claude Code, "Instalar hook" em Configurações › IA › Claude Code (ou no botão do aviso na aba IA) grava o bloco acima em `~/.claude/settings.json` sem precisar colar. Para os outros dois, "Instalar hook" acrescenta o mesmo `hooks/claude-session.sh` com o argumento `codex` em `~/.codex/hooks.json` (ou `$CODEX_HOME`) e com `gemini` em `~/.gemini/settings.json`, sem mexer nos hooks que já existem (o arquivo anterior fica em `<arquivo>.frodo.bak`). Reinicie o CLI depois; o Codex pede para confiar no hook novo.

- **Codex:** sessões com status e pedidos de permissão permitidos ou negados pela ilha, como no Claude Code. Cotas (janela de 5 h e semana) e consumo vêm de `~/.codex/sessions/**/rollout-*.jsonl`.
- **Gemini CLI:** só status. O Gemini não deixa responder pedidos por hook (`BeforeTool` com `allow` não pula a confirmação e `Notification` é só aviso), então a pílula avisa e oferece Abrir. Consumo vem de `~/.gemini/tmp/*/chats/`; a cota é estimada contando os pedidos desde a meia-noite do Pacífico contra o limite escolhido (1.000, 1.500 ou 2.000).

## Scripts

| Comando                 | O que faz                                                                               |
| ----------------------- | --------------------------------------------------------------------------------------- |
| `npm run build`         | Compila `src/` para `dist/` e copia metadata, CSS, ícones, schemas e hooks              |
| `npm run typecheck`     | `tsc` em modo strict no código e nos testes                                             |
| `npm run lint`          | ESLint (typescript-eslint strict + stylistic e fronteiras das camadas)                  |
| `npm run format`        | Prettier                                                                                |
| `npm test`              | Jasmine rodando no `gjs`, com todo `*.spec.ts` de `src/` e `tests/`                     |
| `npm run check`         | Tudo acima, menos o build                                                               |
| `npm run smoke`         | Build e gnome-shell headless isolado: liga, desliga e religa a extensão                 |
| `npm run devkit`        | Build e gnome-shell aninhado numa janela para conferir ao vivo                          |
| `npm run screenshots`   | Build e gnome-shell headless com dados de exemplo; grava `docs/*.png` e `docs/demo.gif` |
| `npm run pack -- X.Y.Z` | Build e `frodo-linux-X.Y.Z.zip` para a release e o extensions.gnome.org                 |

## Imagens

As imagens deste README e do da raiz saem de `npm run screenshots` (`tools/screenshots/run.sh`). Ele sobe um gnome-shell headless isolado, como o smoke, com dados de exemplo: sessões do Claude Code pelo hook de verdade, cotas do Codex num rollout falso, eventos num calendário local, notificações por `notify-send`, um player MPRIS (`tools/screenshots/mpris.js`) e um GitHub falso (`tools/screenshots/github.py`, apontado por `FRODO_GITHUB_GRAPHQL_URL`, com um token de mentira no `hosts.yml` do ambiente isolado). Uma extensão auxiliar (`tools/screenshots/probe/`) libera o `Eval` do shell e move um ponteiro virtual só para passar o mouse na pílula; abas e botões são acionados com `emit('clicked')`, sem clique de verdade, para não mexer no Wi-Fi ou Bluetooth reais. O nome da rede no tile de Wi-Fi vira "Casa".

O GIF é gravado pelo `org.gnome.Shell.Screencast`, convertido em quadros pelo GStreamer e montado pelo `tools/screenshots/gif.py` (Pillow). Precisa de `gst-launch-1.0` com o decodificador do MP4 e de `python3-pil`. Rode de novo quando a UI mudar e confira as imagens antes do commit.

## Estrutura

Código agrupado por camada e domínio. Import só desce: `app → pill, tabs → features → settings → shared`.

```
src/
  extension.ts            enable/disable: ícones, createServices, barra do topo, ilhas e atalhos
  app/                    a ilha: services.ts (cria os serviços), island.ts (um monitor), island-manager.ts
                          (um por monitor), panel-content.ts, header.ts, tab-bar.ts, power-menu.ts,
                          top-bar-visibility.ts e monitors.ts; island.ts compõe island-motion.ts (animação),
                          island-pointer.ts (hover e borda), island-placement.ts (posição), island-presence.ts
                          (pílula coberta e espiada) e island-surface.ts (vidro)
  pill/                   pílula: visão ociosa, visão de atividade, feed, prioridade, fila e falhas
  tabs/<aba>/             uma pasta por aba: general, calendar, workspaces, claude (aba IA), notifications, performance, mixer,
                          github, spotify, settings
  features/<domínio>/     regra pura e serviço de cada fonte de dados: claude, codex, gemini, github, media, meetings,
                          notifications, spotify, system, workspaces
  settings/               GSettings tipado, valores do schema, perfis do Claude, atalho e abas
  shared/                 Emitter, Disposables, Timer, formatação, geometria, curva de mola, leitura de arquivo, nível,
                          contrato da ilha para as abas (island-handle.types.ts), lançador de terminal e shell-internals.ts
    ui/                   componentes St: botões, cards, layout, anel, barra de segmentos, ícones, empréstimo de ator,
                          movimento (motion.ts), aviso de falha das abas
  types/                  declarações que faltam nos tipos @girs
  **/<módulo>.const.ts    constantes do módulo (NOME_EM_MAIÚSCULA), ao lado dele
  **/<módulo>.types.ts    tipos e interfaces do módulo, ao lado dele
tests/                    runner Jasmine (entry.js acha todo *.spec.ts), polyfills e fixtures
tools/smoke.sh            gnome-shell headless isolado: liga, desliga e religa a extensão
tools/devkit.sh           gnome-shell aninhado numa janela, isolado, para conferir ao vivo
tools/screenshots/        imagens da doc: run.sh (headless com dados de exemplo), probe, player MPRIS e GIF
docs/                     imagens geradas por npm run screenshots
../shared/hooks/          hook do Claude Code que grava o estado de cada sessão (o build copia para dist/hooks/)
../shared/icons/          ícones SVG simbólicos (créditos em ../shared/icons/README.md)
```

Fontes de dados em `src/features/`:

- Configurações (`src/settings/frodo-settings.ts`): GSettings tipado.
- RAM e bateria (`system/system-state-service.ts`, `system/memory-service.ts`, `system/battery-service.ts`): leitura de `/proc/meminfo` e UPower. A memória é lida a cada 30 s para o alerta de RAM alta e a cada 5 s só enquanto a pílula mostra RAM.
- Notificações (`notifications/notification-bridge-service.ts`): fila do shell, contagem e avisos para a pílula. Abrir uma notificação a ativa e traz o app dela para a frente, porque apps que tratam o clique sem token de ativação (Electron, Chrome) não ganham o foco sozinhos no Wayland.
- Programas em segundo plano (`system/background-apps-service.ts`): todo app lançado pelo GNOME roda num escopo `app-*` do systemd; o Frodo lê esses escopos (só com o card visível, a cada 5 s) e conta o app quando algum processo do escopo é o executável dele (caminho real, nome ou a mesma pasta do lançador) ou tem o nome dele, e só se o app aparece no menu de aplicativos (escopo com `.desktop` escondido, como o `com.google.Chrome`, cai no gêmeo visível com o mesmo executável). Restos que o app deixou no escopo (um `ssh-agent`, por exemplo) não contam. Também entram os ícones de bandeja (`org.kde.StatusNotifierWatcher`, para app aberto fora de escopo) e o portal `org.freedesktop.background.Monitor` (Flatpak). Fechar pede `quit` ao app e, se ele não tiver, manda SIGTERM aos processos dele (Flatpak sem processo achado: `flatpak kill`).
- Alertas de bateria (`system/battery-alert-service.ts`, regra em `system/battery.ts`).
- Claude (`claude/claude-service.ts`, `claude/claude-client.ts`, `claude/claude-profiles-service.ts`): uso e limites por perfil. Só lê o token de `.credentials.json`; quem renova é o próprio Claude Code. Com o token vencido, os últimos números ficam na tela com "Uso desatualizado. Abra o Claude Code para atualizar." até o Claude Code ser usado de novo.
- Transcrições do Claude (`claude/claude-transcripts-service.ts`): índice persistente em `$XDG_CACHE_HOME/frodo/claude-index.json`, lido em pedaços e só nos bytes novos.
- Sessões de IA (`claude/claude-sessions-service.ts`): estado vindo do hook (Claude Code, Codex e Gemini CLI, cada uma com o seu `provider`), acompanhado com `Gio.FileMonitor`; também instala os hooks do Codex e do Gemini.
- Codex (`codex/codex-service.ts`): cotas pela cauda do rollout mais novo e consumo dos últimos 30 dias.
- Gemini CLI (`gemini/gemini-service.ts`): pedidos do dia (cota estimada) e consumo dos últimos 30 dias.
- Mídia (`media/media-service.ts`): MPRIS com proxies próprios.
- Áreas de trabalho (`workspaces/workspaces-service.ts`), gravação de tela (`system/recording-service.ts`), volume (`system/volume-service.ts`) e reuniões (`meetings/meetings-service.ts`, com o link do Meet por `meetings/meet-link-client.ts`).
- Mixer (`system/mixer-service.ts`): streams de cada app, saída, microfone e apps gravando pelo `Gvc.MixerControl` do shell, só por sinais.
- Spotify (`spotify/spotify-service.ts`, `spotify/spotify-client.ts`): Web API pelo `Soup`, login PKCE com `Soup.Server` só durante o login e token de renovação pelo `libsecret`. Player do frodo (`spotify/soloist-service.ts`, `spotify/soloist-client.ts`): instala, liga e desliga o Spotify Soloist por `Gio.Subprocess` e lê o log dele para pareamento e ociosidade. Com o frodo tocando, pausar, retomar, pular, volume, aleatório e repetir vão pelo websocket local do Soloist (`--ws 127.0.0.1:0`), sem passar pelo servidor do Spotify.
- Desempenho (`system/performance-service.ts`): CPU, memória, disco e processos por `/proc`, GPU pelo `fdinfo` do DRM (Intel e AMD; NVIDIA proprietária não expõe), a cada 2 s só com a aba aberta.

Regras da arquitetura:

- Import só desce: `app → pill, tabs → features → settings → shared` (ESLint).
- Em `features/`, só `*-service.ts` e `*-client.ts` falam com o GNOME; o resto é regra pura, coberta por testes (ESLint).
- Feature não importa feature; aba não importa aba (ESLint). As abas falam com a ilha pelo `IslandHandle`.
- Spec ao lado do arquivo que testa (`<nome>.spec.ts`), descoberto sozinho pelo `npm test`.
- Serviço não conhece a UI; a UI assina eventos tipados (`Emitter`).
- Todo `connect`, timer e patch feito no `enable()` é desfeito no `disable()` através de `Disposables` (`npm run smoke` religa a extensão).
- Acesso a internals privados do shell fica isolado em `src/shared/shell-internals.ts`.
- Controles do sistema reaproveitam o Quick Settings nativo do GNOME (emprestado enquanto a ilha está aberta), em vez de reimplementá-los.
- Cor só existe no `stylesheet.css`. O código TypeScript não guarda cor; o desenho em Cairo lê a cor do tema (`get_theme_node()`).
- O destaque (tile ligado, dia selecionado, botão primário, contador de janelas do app, anel da área ativa) vem do accent do sistema (`-st-accent-color`), então trocar o accent do GNOME muda a ilha na hora. Só as cores de marca e de estado (Claude, modelos, ok, aviso e perigo) são fixas.
- Card ou página que lê disco ou D-Bus periodicamente só roda enquanto está visível (`whileMapped`).

## Licença e créditos

Frodo é distribuído sob a **GPL-2.0** (`LICENSE`).

A lógica da aba do Claude (leitura das credenciais do Claude Code, renovação do token, janelas de uso, uso extra, ritmo e projeção, plano da assinatura e perfis) foi portada para TypeScript a partir do [Claude Code Usage Monitor](https://github.com/dvdstelt/ClaudeCodeUsage), de Dennis van der Stelt, também GPL-2.0.

Ícones: [Phosphor Icons](https://phosphoricons.com) (MIT) e logo do Claude do [Simple Icons](https://simpleicons.org) (CC0). Detalhes em `../shared/icons/README.md`.
