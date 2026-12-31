# Frodo Linux em sete idiomas

A extensão do GNOME passa a falar inglês, português, espanhol, japonês, alemão, francês e coreano. Ela abre no idioma do computador e deixa
trocar nas Configurações. A documentação do repositório passa a ter o inglês como versão principal, com uma versão em português ao lado.

## Por quê

O Frodo foi enviado ao extensions.gnome.org em 2026-12-31. A página de lá é em inglês e recebe gente do mundo todo, mas a interface e a
documentação só existem em português do Brasil. (O motivo é leitura minha; o dono não corrigiu.)

## Decidido com o dono

- Idiomas da extensão: inglês, português, espanhol, japonês, alemão, francês e coreano.
- O padrão é Automático, que segue o idioma do computador. A troca fica nas Configurações.
- Traduções num catálogo tipado em TypeScript, um arquivo por idioma.
- Todas as docs vão para inglês, com versão em português: não só os READMEs. Docs só nesses dois idiomas.
- A hora segue o formato de 12 ou 24 horas escolhido no GNOME.
- Computador em outro idioma usa inglês, inclusive nos controles do GNOME que aparecem dentro da ilha.

Apresentado ao dono na conversa, sem objeção:

- A troca vale na hora, sem sair da sessão.
- O app macOS continua só em português.
- `CLAUDE.md` e `docs/agents/` ficam só em inglês. Specs e planos ficam em português.
- Commits e changelog em inglês daqui para a frente; o histórico não muda.

Ajustado ao entrar os quatro idiomas novos: quatro PRs. O primeiro leva a extensão em inglês, português e espanhol; o segundo, os outros quatro
idiomas; o terceiro, as docs de uso com imagens; o quarto, as docs de contribuição.

## Metas

- Nenhum texto que o Frodo mostra em idioma diferente do escolhido, incluindo nomes acessíveis, notificações, avisos na tela (OSD) e a página de
  retorno do login do Spotify.
- Quem usa o computador em português e em 24 horas não percebe diferença, fora o seletor novo.
- Texto que falta em um idioma impede a compilação.
- Quem lê só inglês instala, usa e contribui sem precisar do português.

## Fora do escopo

- Traduzir o app macOS. O README dele vai para inglês e diz que a interface é em português.
- Outros idiomas, como o chinês. O catálogo aceita mais um arquivo depois.
- Um seletor de 12 ou 24 horas no Frodo. Quem manda é o do GNOME.
- Reescrever changelog, commits, specs, planos e nomes de teste que já existem.
- Enviar a versão nova ao extensions.gnome.org. É decisão do dono depois da release.

## O que seria um fracasso

- Tela meio traduzida: um erro guardado, um rótulo de tabela ou um nome acessível que ficou em português.
- Texto cortado em algum idioma na pílula, nas abas ou nos seletores. O alemão é o mais comprido.
- Tradução errada em Permitir ou Negar.
- Trocar o idioma e perder o que está em andamento: música do player do Frodo, sessões na lista ou um pedido de permissão aberto.
- As duas versões de uma doc divergirem em silêncio.

## Caminhos

1. **Catálogo tipado (escolhido).** Um arquivo por idioma, com texto simples como texto e frase com número ou nome como função. O
   compilador acusa o que falta, e cada língua monta a frase na própria ordem, com o próprio plural e gênero. Custo: cada texto precisa de
   um nome, e quem traduz edita um `.ts`.
2. **Frase em inglês como chave.** Código mais direto de ler, mas a mesma palavra em inglês pede traduções diferentes ("None" é "Nenhum" ou
   "Nenhuma") e plural vira caso especial.
3. **Arquivos `.po`.** Formato conhecido por tradutores, mas o gettext do GNOME segue o idioma da sessão inteira. Trocar só no Frodo exigiria
   um leitor próprio, e texto faltando só apareceria com a extensão rodando.

## A extensão (PR 1)

### Catálogo

- `linux/src/shared/i18n/` tem um arquivo por idioma (`en.ts`, `pt.ts`, `es.ts` no PR 1; `ja.ts`, `de.ts`, `fr.ts`, `ko.ts` no PR 2). O tipo do
  catálogo sai do inglês (`typeof en`); os outros são declarados com esse tipo. Fica em `shared/` porque todas as camadas usam texto.
- Textos agrupados por área (`settings`, `github`, `spotify`, `pill`…), não por arquivo de origem.
- Rótulo por tipo (aba, tipo de alerta, status) é um objeto com as mesmas chaves do tipo. Como `shared/` não importa `settings/`, quem garante
  que não falta chave é o uso: `t.tabs[id]`, com `id: TabId`, não compila se faltar uma.
- O módulo exporta `t`, o catálogo atual, e `setLanguage`. `t` é lido na hora de mostrar o texto.
- **Constante de módulo não guarda texto.** Ela é avaliada na importação, antes de o idioma ser conhecido, e ficaria presa. As tabelas de
  hoje em `*.const.ts` (`TAB_LABELS`, `SECTIONS`, `KIND_LABELS`, `PILL_MODES`…) ficam com `id`, ícone e ordem; o rótulo vem do catálogo quando
  a tela é montada. O ESLint passa a recusar a importação do catálogo em `*.const.ts`.
- Frase é uma função inteira por idioma, nunca pedaços colados no código. Isso vale para as que hoje são montadas, como o nome acessível da
  cota ("Sessão do Claude: 42% da cota de 5 h restante").

### Idioma escolhido

- Chave nova no schema: `language`, com `auto` e o código de cada idioma (`en`, `pt`, `es`, `ja`, `de`, `fr`, `ko`). Padrão `auto`. Entra em `frodo-settings.ts` como as outras escolhas.
- Em `auto`, percorre `GLib.get_language_names()` na ordem e usa o primeiro que comece com o código de um idioma do Frodo. Sem nenhum, inglês. A regra é
  uma função pura que recebe a lista, com teste. Assim `pt_PT` usa o português do Brasil e `LANGUAGE=it:es` usa espanhol.
- O idioma é definido no `enable()`, antes de criar serviços e tela.

### Seletor

Primeiro grupo de Configurações › Geral:

```
Idioma
  Idioma do Frodo                                   [Automático      ▾]
  Automático usa o idioma do computador, ou inglês se o Frodo não fala esse idioma.
```

Oito opções não cabem em botões lado a lado, então é uma lista que abre, como a de dispositivos do Mixer. O nome de cada idioma aparece nele
mesmo (English, Português, Español, 日本語, Deutsch, Français, 한국어); só "Automático" é traduzido.

### Troca na hora

- Mudou a chave: define o idioma, desmonta a interface e monta de novo. Os serviços continuam de pé, então música, sessões e pedidos de
  permissão não se perdem. `IslandManager` já refaz tudo quando os monitores mudam.
- Se a ilha estava aberta nas Configurações, ela reabre em Configurações › Geral, no mesmo monitor, sem animação e com o foco no seletor.
  Se estava fechada (chave mudada por fora), continua fechada.
- A troca parte de um clique num item de menu que vai ser destruído. A remontagem espera o clique terminar.

### Texto guardado em serviço

Alguns serviços guardam a frase pronta e a mostram depois; ela ficaria no idioma antigo. Eles passam a guardar o motivo, ou uma função que lê
o catálogo, e a frase nasce na leitura. O que é público (`error`, `notice`) continua devolvendo texto. Casos conhecidos:

- `spotify-service.ts`: `#error` e `#notice`; os dois recebem `error.message` em parte dos casos. Também o título "Faixa sem nome" ou "Sem
  nome" guardado no item do player (`spotify.ts`).
- `soloist-service.ts`: `#error`.
- `github-service.ts`: `#errorMessage`, só para "resposta inesperada". Mensagem que vem do GitHub fica como veio.
- `claude-service.ts`: `error` de cada perfil, o rótulo das janelas de cota, "ativo" no subtítulo da conta e os valores de uso extra, guardados
  com vírgula decimal ("USD 12,34"). O perfil é copiado com `...`, que avaliaria um getter na hora; cuidado aí.
- `claude-sessions.ts` e `claude-sessions-service.ts` (ao negar um pedido): os passos "Pensando" e "Compactando contexto".
- `gemini-usage.ts`: o projeto "outro", de pasta sem nome conhecido. Fica guardado com os dados do arquivo, que não é relido se não mudar.

`'Outro'` tem dois papéis. Em `claude-transcript.ts` é o identificador de família e forma a classe `.frodo-model-outro` do `stylesheet.css`: vira
`other` nos dois lugares, ou a cor some. Em `codex-usage.ts` e `gemini-usage.ts` é rótulo de modelo sem nome e vai para o catálogo.

Notificação já enviada fica no idioma em que saiu. O nome do segredo no chaveiro também.

### Números e datas

- As funções de `format.ts` e os `toLocaleString('pt-BR')` seguem o idioma atual: `en-US`, `pt-BR`, `es-ES`, `ja-JP`, `de-DE`, `fr-FR` e `ko-KR`.
- Também seguem o idioma: os valores de uso extra (`claude-usage.ts`), o dia e mês do gráfico de 30 dias (`consumption.ts`, "12/31" em inglês) e
  os limites do Gemini citados dentro de uma frase das Configurações.
- Dias, meses e a ordem da data ficam no catálogo. Os tokens usam a forma compacta do `Intl`, sem casa decimal abaixo de um milhão. Ela já dá em
  português os mesmos textos de hoje.

Quinta, 31 de dezembro; 182.000, 1.500.000 e 2.100.000.000 tokens:

| Idioma    | Data           | Tokens                            |
| --------- | -------------- | --------------------------------- |
| Inglês    | Thu, Dec 31    | `182K`, `1.5M`, `2.1B`            |
| Português | Qui, 31 dez    | `182 mil`, `1,5 mi`, `2,1 bi`     |
| Espanhol  | Jue, 31 dic    | `182 mil`, `1,5 M`, `2100 M`      |
| Japonês   | 12月31日(木)   | `18万`, `150万`, `21億`           |
| Alemão    | Do., 31. Dez.  | `182.000`, `1,5 Mio.`, `2,1 Mrd.` |
| Francês   | Jeu. 31 déc.   | `182 k`, `1,5 M`, `2,1 Md`        |
| Coreano   | 12월 31일 (목) | `18만`, `150만`, `21억`           |

### Controles emprestados do GNOME

Os blocos da aba Geral (Wi-Fi, Bluetooth, modo de energia, não perturbe, modo avião, luz noturna e estilo escuro), os menus deles e dos sliders e o
calendário são do próprio GNOME e nascem no idioma do computador. Na pílula eles são só ícones, sem texto.

- **Quando:** só se o idioma do Frodo for diferente do idioma do computador. Computador em francês mostra tudo em inglês; computador em
  português com o Frodo em espanhol mostra em espanhol. Com os dois iguais, nada é tocado.
- **Como:** o Frodo pergunta ao GNOME a tradução de cada frase conhecida (`dgettext('gnome-shell', 'All Networks')`), acha o rótulo com esse texto no
  controle emprestado e mostra a frase do catálogo no lugar. Se o GNOME reescrever o rótulo, troca de novo. Testado com o GNOME em português: a
  consulta devolve o texto que aparece na tela.
- **O que cobre:** nome e estado dos blocos, títulos e ações fixas dos menus ("Todas as redes", "Configurações de Bluetooth", "Conectar"), e no
  calendário o mês, as letras dos dias, "Hoje", a data do dia escolhido, "Nenhum evento" e "Dia inteiro".
- **Devolução:** ao devolver o controle, o texto original volta. O menu do GNOME fora da ilha nunca muda de idioma.
- **O que continua no idioma do computador:** janelas que o GNOME abre fora da ilha, como a que pede a senha do Wi-Fi, e frase nova de uma
  versão futura do GNOME que ainda não esteja na lista.
- O controle continua emprestado, como manda o ADR 0004, que ganha uma linha sobre a troca de texto. O acesso a partes internas do GNOME fica em
  `shell-internals.ts`.

### Hora em 12 ou 24 horas

O GNOME guarda a escolha em `clock-format` (`24h` ou `12h`), no mesmo schema `org.gnome.desktop.interface` de onde o Frodo já lê os segundos.
Hoje o Frodo ignora essa chave e mostra sempre 24 h.

- O formato não depende do idioma: inglês com 24 h e português com 12 h funcionam.
- Em 12 h: "3:42 PM" em inglês, português, alemão e francês, "3:42 p. m." em espanhol, "午後3:42" em japonês e "오후 3:42" em coreano. Com
  segundos, "3:42:07 PM". Em 24 h, "15:42", como hoje.
- Vale para toda hora que o Frodo escreve: relógio da pílula, da ilha e da espiada, próxima espiada, "Atualizado às", reinício das cotas, aviso do
  GitHub parado e as horas do gráfico de consumo ("14h" vira "2 PM"). Hoje isso está em `formatClock`, `clockTime` e três `format('%H:%M')`
  soltos; passa a sair de uma função só, em `shared/format.ts`.
- Mudou no GNOME, a ilha acompanha na hora, pelo mesmo caminho da troca de idioma.
- Duração não muda ("1:05:30" de gravação, "2 h 10 min").

### O que não passa pelo catálogo

- Texto nativo do GNOME fora do que a seção "Controles emprestados do GNOME" cobre.
- Texto que vem de fora: títulos de eventos e músicas, nomes de rede e as mensagens de erro que o GitHub e o Claude mandam. As do Spotify não
  entram aqui: o Frodo as troca pelas próprias frases (`ERROR_TEXT`), que vão para o catálogo.
- Nomes próprios: Claude, Codex, Gemini, GitHub, Spotify, Bluetooth.
- Erro de programação (`throw` que só aparece no log): inglês direto no código.

### Mensagem do hook ao negar

`shared/hooks/claude-session.sh` responde ao assistente "Negado pela ilha do Frodo.". O script é um só para Linux e macOS e não conhece o idioma
escolhido. A mensagem passa a ser "Denied from the Frodo island." nas duas plataformas, porque quem a lê é o assistente. Os testes dela no hook
e no macOS mudam junto. É a única mudança de texto que o macOS recebe.

### Tom e termos

Frases curtas. Tratamento: "você" em português, "you" em inglês, "tú" em espanhol neutro, "Sie" em alemão, "vous" em francês, forma educada em
japonês (です/ます) e em coreano (합니다). Termos do GNOME em cada idioma quando o texto fala de algo do GNOME. Termos do Frodo:

| Português         | Inglês         | Espanhol               | Japonês          | Alemão          | Francês                  | Coreano      |
| ----------------- | -------------- | ---------------------- | ---------------- | --------------- | ------------------------ | ------------ |
| ilha              | island         | isla                   | アイランド       | Insel           | îlot                     | 아일랜드     |
| pílula            | pill           | píldora                | ピル             | Pille           | pastille                 | 알약         |
| lingueta          | sliver         | lengüeta               | つまみ           | Lasche          | languette                | 손잡이       |
| aba               | tab            | pestaña                | タブ             | Tab             | onglet                   | 탭           |
| IA (aba)          | AI             | IA                     | AI               | KI              | IA                       | AI           |
| Áreas de trabalho | Workspaces     | Espacios de trabajo    | ワークスペース   | Arbeitsflächen  | Espaces de travail       | 작업 공간    |
| cota              | quota          | cuota                  | 使用枠           | Kontingent      | quota                    | 할당량       |
| Permitir uma vez  | Allow once     | Permitir una vez       | 1回だけ許可      | Einmal erlauben | Autoriser une fois       | 한 번만 허용 |
| Negar             | Deny           | Rechazar               | 拒否             | Ablehnen        | Refuser                  | 거부         |
| Aguardando você   | Waiting on you | Esperando tu respuesta | あなたの応答待ち | Wartet auf Sie  | En attente de votre part | 응답 대기 중 |
| Configurações     | Settings       | Configuración          | 設定             | Einstellungen   | Paramètres               | 설정         |

"Sliver" em vez de "tongue" (o nome no código), que soa estranho na tela; "tab" já é aba.

Ninguém fluente em japonês, alemão, francês ou coreano revisou as traduções. O README e o `CONTRIBUTING.md` dizem isso e mostram o arquivo a corrigir.

### Metadados

`metadata.json` troca "The interface is in Brazilian Portuguese." por "The interface is available in English, Portuguese and Spanish.", com os outros quatro idiomas a partir do PR 2. O aviso da
área de transferência continua. O README e o `PRODUCT.md`, que dizem que a interface é só em português, mudam no PR 1 só nessa frase.

### Testes

- `tests/setup.ts` define português. Os testes de hoje continuam comparando as mesmas frases e provam que o texto em português não mudou. Só
  mudam os que importam frase de `*.const.ts` (`STALE_USAGE_MESSAGE`, `NO_DEVICE`), o que espera `'Outro'` como família e o da mensagem do
  hook. Função pura que hoje devolve frase pronta continua devolvendo, ou o teste dela muda no mesmo commit sem mudar a frase esperada.
- Testes novos, um por vez, vistos falhando antes: escolha do idioma, formatos de número e data por idioma, hora em 12 e 24 h, troca e devolução do texto nativo, plurais, cada texto guardado
  mudando de idioma sem recriar o serviço.
- Um teste percorre os catálogos e recusa texto idêntico ao inglês em qualquer outro idioma, fora uma lista curta de nomes próprios e
  palavras iguais nas línguas. É o que pega tradução esquecida, que o compilador não vê.
- O ESLint recusa letra acentuada, japonesa ou coreana em texto fora do catálogo e dos testes. Texto em inglês solto no código fica para a revisão.
- O smoke liga a extensão, troca para cada idioma e confere que segue ativa e sem erro no log. O GSettings dele é em memória, então a troca
  precisa partir de dentro do shell (`gsettings set` de fora não chega).
- Conferência visual no shell headless, 1440x900, em todos os idiomas: as nove abas, as oito seções das Configurações e os estados da pílula.
  Nada cortado nem sobreposto, com a pílula conferida também em 12 h, que é mais larga. Depois de fechar a ilha, o menu rápido e o calendário do
  GNOME são conferidos no idioma original.

## Docs de uso (PR 3)

- `README.md`, `linux/README.md` e `macos/README.md` em inglês. A versão em português vai para `README.pt-BR.md`, ao lado de cada um.
- No topo de cada arquivo, uma linha leva ao outro idioma. Link entre docs leva à versão do mesmo idioma. O parágrafo "English:" do README da
  raiz sai.
- O README em inglês do macOS avisa logo no início que a interface é em português e cita os rótulos como aparecem na tela, com a tradução
  entre parênteses.
- `npm run screenshots` passa a gerar inglês e português, com dados de exemplo no idioma da imagem ("Daily do time", "Fatura de outubro"). As
  imagens em inglês ficam em `linux/docs/`, com nome em inglês; as em português, em `linux/docs/pt-BR/`, com os mesmos nomes. O roteiro hoje
  aperta botões pelo texto, então o texto de cada botão passa a depender do idioma.
- As imagens das abas Geral e Desempenho mostram apps e processos da máquina: conferir antes do commit, como hoje.
- `get.sh` e `install.sh` falam com quem instala; as mensagens vão para inglês, sem segunda versão.
- As notas de release do macOS, escritas pelo `release-macos.yml`, vão para inglês.

## Docs de contribuição (PR 4)

- Em inglês, com `.pt-BR.md` ao lado: `linux/CONTRIBUTING.md`, `GLOSSARY.md`, `DESIGN.md`, `PRODUCT.md` e os ADRs.
- `shared/icons/README.md` vai no `frodo-logos.zip`: só em inglês. `linux/CREDITS.md` já está em inglês.
- Os ADRs ganham nome de arquivo em inglês, mantendo o número. As referências a eles acompanham.
- Só em inglês: `CLAUDE.md` (raiz, Linux e macOS). `docs/agents/` já está em inglês.
- O glossário em inglês mantém o termo da tela em português ao lado do nome no código, porque o app macOS ainda usa esses rótulos.
- `tools/design-tokens.test.sh` continua lendo só o `DESIGN.md`. O comportamento do teste não muda.
- Mensagens do ESLint, do `pack.sh` e dos outros scripts vão para inglês.
- ADR novo: catálogo próprio em vez do gettext, com os caminhos acima.
- **Regra nova:** quem muda uma doc muda as duas versões no mesmo commit. Um teste em `npm run check` compara cada par e falha se a quantidade
  de títulos, blocos de código ou imagens for diferente. O `ci-linux.yml` passa a rodar quando qualquer `.md` coberto muda.

## Commits e release

- A regra de commit em inglês entra no PR 1, junto com os títulos do changelog no `release-please-config.json` ("Features", "Bug fixes",
  "Performance"). Assim a próxima release já sai toda em inglês.
- Nomes de testes novos em inglês a partir do PR 1.
- A extensão sobe como 1.10.0, pelo fluxo normal.

## Restrições

- `pack.sh` recusa linha com mais de 200 caracteres no pacote. Texto longo do catálogo precisa caber ou ser quebrado.
- Sem dependência nova em runtime e sem comentário no código.
- Regras de camada do ESLint continuam valendo.

## Fica com quem constrói

- Nomes das chaves e divisão das áreas do catálogo.
- Forma de guardar o motivo em cada serviço.
- Ordem dos commits dentro de cada PR.
- Redação das traduções, dentro do tom e dos termos acima.
- Ajuste de largura onde um idioma não couber, só com os tokens do `DESIGN.md`.

## Passos que dependem do dono

- A descrição do repositório no GitHub está em português. Proposta: "Dynamic island for GNOME Shell 50 and macOS: approve Claude Code and Codex
  requests, watch your AI quotas and control the system from a pill." Só muda com o ok dele.
- A imagem de compartilhamento (`linux/docs/social.png`) é enviada à mão em Settings › Social preview.
