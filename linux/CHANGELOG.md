# Changelog

## [1.10.3](https://github.com/matheusjurkovich/frodo/compare/linux-v1.10.2...linux-v1.10.3) (2027-01-02)


### Bug fixes

* session window lookup and live mark no longer read files synchronously ([bfd091f](https://github.com/matheusjurkovich/frodo/commit/bfd091f3ac914bd7597cfa4ef3c86dd30727c51d))

## [1.10.2](https://github.com/matheusjurkovich/frodo/compare/linux-v1.10.1...linux-v1.10.2) (2027-01-01)


### Bug fixes

* changed file count follows the chosen language ([4233a68](https://github.com/matheusjurkovich/frodo/commit/4233a6884184814cc08316b30b2b53f0cf8167f3))
* island changes instantly with gnome's reduced motion on ([5cfed07](https://github.com/matheusjurkovich/frodo/commit/5cfed0769e435a47949eb2eff13f6a00737331d0))

## [1.10.1](https://github.com/matheusjurkovich/frodo/compare/linux-v1.10.0...linux-v1.10.1) (2026-12-31)


### Bug fixes

* installer picks the highest version, not the first listed ([3d2b2d6](https://github.com/matheusjurkovich/frodo/commit/3d2b2d6af807da41291d7465a946651746534151))

## [1.10.0](https://github.com/matheusjurkovich/frodo/compare/linux-v1.9.0...linux-v1.10.0) (2026-12-31)


### Features

* borrowed gnome controls speak the chosen language ([93079b0](https://github.com/matheusjurkovich/frodo/commit/93079b0c77cca57ccd5f6d6a8cbbbb399b61bd13))
* dates, numbers and clock follow the language and the gnome clock format ([098215a](https://github.com/matheusjurkovich/frodo/commit/098215ad6a764d3354472957b3c9d33c413db0e9))
* japanese, german, french and korean ([54f58f6](https://github.com/matheusjurkovich/frodo/commit/54f58f6a7b156181d541f96d082176cb1d37267e))
* language picker in general settings ([4664cc7](https://github.com/matheusjurkovich/frodo/commit/4664cc77ada546426b7f05c3bd297819fff8a791))
* language setting applied live without restarting services ([6fe87f4](https://github.com/matheusjurkovich/frodo/commit/6fe87f4be0af777782f349b5030bd08ccaad94ae))
* pill, header and notifications in the chosen language ([5142851](https://github.com/matheusjurkovich/frodo/commit/51428516bce1d333d6a78eae9de6a65dba199038))
* quota and session texts in the chosen language ([81c058f](https://github.com/matheusjurkovich/frodo/commit/81c058f562538e79cdf31e3cfa6b200c5a0b37f5))
* service messages in the chosen language ([295725e](https://github.com/matheusjurkovich/frodo/commit/295725e7c0946c48a9c6849b98a31752778ea3d3))
* settings in the chosen language ([70f34e7](https://github.com/matheusjurkovich/frodo/commit/70f34e718a6af0f9dc365847df68c132a9346340))
* tabs in the chosen language ([a58cffd](https://github.com/matheusjurkovich/frodo/commit/a58cffdf3dcaf34735f453a734b46133bb737dd3))
* typed catalog and language choice ([6b31399](https://github.com/matheusjurkovich/frodo/commit/6b31399c46f3b6ebebfac1d0211944ff46d68b30))


### Bug fixes

* 12 hour clock stays right after a time zone change ([520567f](https://github.com/matheusjurkovich/frodo/commit/520567fa2b51c565b39ce3e02e9b15a764b29312))
* deny message from the hook in english ([73ebeae](https://github.com/matheusjurkovich/frodo/commit/73ebeae1894e129c2daf8bc2ad7396b13a0a2ab6))
* event and network names stay as written in borrowed controls ([e2aa480](https://github.com/matheusjurkovich/frodo/commit/e2aa480de838b33c66f4c4d26cd2dbc34e3d6dd1))
* package check counts characters, not bytes ([0d69eed](https://github.com/matheusjurkovich/frodo/commit/0d69eed5dd736cc4782317a071e6834ad996ddcd))
* sound buttons follow the chosen language and two shorter texts ([4c091b5](https://github.com/matheusjurkovich/frodo/commit/4c091b55dfe2685f3c02af17a4e2742d7c48aebb))

## [1.9.0](https://github.com/matheusjurkovich/frodo/compare/linux-v1.8.1...linux-v1.9.0) (2026-12-31)


### Novidades

* botão para remover o hook dos assistentes ([1d1a241](https://github.com/matheusjurkovich/frodo/commit/1d1a241712a2fae5d86d6bf83a2eff4d9667ee8b))
* pacote pronto para a revisão do extensions.gnome.org ([1525747](https://github.com/matheusjurkovich/frodo/commit/152574749f3760afb66397b604a626804f096caf))
* player do spotify só baixa versão nova quando você clica em atualizar ([b4e7482](https://github.com/matheusjurkovich/frodo/commit/b4e748201ea7ed83ffd4a4b1ffe53e690c4cd6d4))


### Correções

* player do spotify lê e grava arquivos sem travar o shell ([c2b6258](https://github.com/matheusjurkovich/frodo/commit/c2b625857068cf6c16df4e801754e5d4c1b7a1d7))
* spotify desconectado no meio do carregamento não volta como conectado ([62230ce](https://github.com/matheusjurkovich/frodo/commit/62230ce863f618548bf4dcd57b9d0b94c236fb98))

## [1.8.1](https://github.com/matheusjurkovich/frodo/compare/linux-v1.8.0...linux-v1.8.1) (2026-12-31)


### Correções

* hook do claude instalado não aparece como ausente na primeira ativação ([6a666c7](https://github.com/matheusjurkovich/frodo/commit/6a666c7691413202307e4850fd387ddd21503346))
* pílula não volta com o passo antigo do claude depois de uma permissão ([d7fe948](https://github.com/matheusjurkovich/frodo/commit/d7fe948d4c37a5c6f8ade21e4e873affa302116c))
* pílula volta a mostrar o trabalho do claude depois de abrir a ilha ([48bd537](https://github.com/matheusjurkovich/frodo/commit/48bd537a4de02bccffcf11053b68edf3981eb7ee))

## [1.8.0](https://github.com/matheusjurkovich/frodo/compare/linux-v1.7.0...linux-v1.8.0) (2026-12-23)


### Novidades

* aba ia diz onde responder e o que falta para ver as sessões ([f7f9140](https://github.com/matheusjurkovich/frodo/commit/f7f9140091c9031bc331dbfe4f997f7fec45dc5a))
* abas e configurações seguem o design system ([9155ab4](https://github.com/matheusjurkovich/frodo/commit/9155ab47c88284480536394475fa327e90fc3421))
* atividade de música da pílula também com o player do frodo ([6faf02d](https://github.com/matheusjurkovich/frodo/commit/6faf02d049b86364d7844045c4fb41407c107b1e))
* configurações dizem o que deu errado e agrupam por assunto ([ef7f26e](https://github.com/matheusjurkovich/frodo/commit/ef7f26e200e221da4699cacd62131cad553515bd))
* github sem login entra pelo terminal e spotify avisa limites e falhas ([d82612f](https://github.com/matheusjurkovich/frodo/commit/d82612f6aff1e4d8c3c6917f1b707629921bf393))
* mídia tocando na pílula, permitir pela pílula opcional e ilha aberta até 75% da tela ([d275ba3](https://github.com/matheusjurkovich/frodo/commit/d275ba312e978735e5ec2310d6f4243ddf9f62ad))
* opção de permitir e negar pela pílula vai para a aba ia ([22fc48b](https://github.com/matheusjurkovich/frodo/commit/22fc48b1aecb06ca89592705ced9a5b4e7f2d256))
* pedido de permissão aparece na sessão da aba ia com o comando ([0774524](https://github.com/matheusjurkovich/frodo/commit/07745243ce567398ead38f966ef1871b06819137))
* pílula com a cor do estado e controles pelo design system ([80a4078](https://github.com/matheusjurkovich/frodo/commit/80a40780d933a7e7f750042cde57894d088e1362))
* teclas de mídia controlam o player do frodo ([1df75bd](https://github.com/matheusjurkovich/frodo/commit/1df75bd19418313bd2eaab2c4960fd0f8e76f14d))
* x na notificação da pílula para fechar ([dee8988](https://github.com/matheusjurkovich/frodo/commit/dee8988a1ed543e36ac887f9d04a468dd0f7c704))


### Correções

* aviso de cota sai quando a pílula muda de cor ([089b15b](https://github.com/matheusjurkovich/frodo/commit/089b15b00d2ff58c8afb73ab49f4d88e3780562c)), closes [#50](https://github.com/matheusjurkovich/frodo/issues/50)
* cabeçalho das configurações fica parado junto com a barra lateral ([374e052](https://github.com/matheusjurkovich/frodo/commit/374e052ea6c5088aff20296c6d688881f27540b9))
* dispositivos de som, microfone e desempenho mostram o que importa ([eeab2e6](https://github.com/matheusjurkovich/frodo/commit/eeab2e65b3250a83301b90fa7348f2889da09fc8))
* ilha aberta não passa dos 75% da tela ao trocar para uma aba longa ([5b39973](https://github.com/matheusjurkovich/frodo/commit/5b39973d6924ab3f84015d5caf8c2cfe6bad49ed))
* item mídia tocando mostra a música do player do frodo ([c0fb17a](https://github.com/matheusjurkovich/frodo/commit/c0fb17a8480499213c6353cc5b5823e82681fbc0))
* pausar o spotify não faz a música voltar e esticar a pílula ([331b078](https://github.com/matheusjurkovich/frodo/commit/331b07896d2e9244d430a8fc843fd38f32b8960f))
* pedido de permissão mostra o comando inteiro e ignora clique duplo ([d6472c6](https://github.com/matheusjurkovich/frodo/commit/d6472c6cf23c3cc14a67c1c837785ef52f481093))
* pílula não estica até a largura da música ao pausar ([b7002c9](https://github.com/matheusjurkovich/frodo/commit/b7002c9e9f2c8128afc2cef4697ee4611c6568c3))
* pílula não fica presa no topo ao fechar a ilha no modo lingueta ([82ef7c3](https://github.com/matheusjurkovich/frodo/commit/82ef7c32ff44b5fe8a450f502ee1d92f9fd91b10))
* player do frodo informa a posição da música no mpris ([96cf923](https://github.com/matheusjurkovich/frodo/commit/96cf923c58e12ca99b02d421765f219c5e2f21df))
* porcentagem da cota do claude é a mesma na pílula e na visão todos ([185c8ee](https://github.com/matheusjurkovich/frodo/commit/185c8ee8821560cf83d040cc54598aa0e5b0a64b)), closes [#52](https://github.com/matheusjurkovich/frodo/issues/52)
* shell sem avisos de layout, de background-position e de ator destruído no desligamento ([f5d8fc1](https://github.com/matheusjurkovich/frodo/commit/f5d8fc102bb684692eabb6bafb12506d6e9cb02e))
* teclado e foco funcionam na ilha e o texto segue o peso do canvas ([c4888a9](https://github.com/matheusjurkovich/frodo/commit/c4888a98ce069c2093d609ceb4b902ecc2726e5c))

## [1.7.0](https://github.com/matheusjurkovich/frodo/compare/linux-v1.6.0...linux-v1.7.0) (2026-12-04)


### Novidades

* aba do spotify com pesquisa, playlists e player ([c023994](https://github.com/matheusjurkovich/frodo/commit/c0239945ed76933627ad20ef5ad3514634b0a121))
* aba do spotify vira controle remoto com um login só ([25dabf8](https://github.com/matheusjurkovich/frodo/commit/25dabf89d46fcad717b923430dc9b187407b1e30))
* chaves do spotify e aba nas configurações ([ebecf09](https://github.com/matheusjurkovich/frodo/commit/ebecf09c0ac0aef5fc9f8e180c82f2f54184ca9e))
* controles do spotify vão pelo websocket do soloist quando o frodo toca ([0cc6fc3](https://github.com/matheusjurkovich/frodo/commit/0cc6fc3f788e88085e083e461e1abde153f0964b))
* login do spotify com pkce ([626afe8](https://github.com/matheusjurkovich/frodo/commit/626afe8be355fb55b6092564c1fd36b19f63933f))
* logo do spotify na aba e nas configurações ([69212cc](https://github.com/matheusjurkovich/frodo/commit/69212cce50e20129cbeee6c0998bde8ea0397285))
* músicas curtidas e mais playlists na aba do spotify ([ccb0e79](https://github.com/matheusjurkovich/frodo/commit/ccb0e79bfc2d9d1d2b60ad4636ff8091198380f8))
* opção de tocar o spotify por um chrome escondido ([6ff64a3](https://github.com/matheusjurkovich/frodo/commit/6ff64a314b78fa04b8027373826094f0a60fc2d1))
* player do frodo com go-librespot no lugar do spotifyd e do chrome ([c1cd55a](https://github.com/matheusjurkovich/frodo/commit/c1cd55a63051ab451d2878b09cddc298bbcd85da))
* player do frodo com spotifyd ([ff0177f](https://github.com/matheusjurkovich/frodo/commit/ff0177fed965fa3d76edd52cbd2d6a77d093c093))
* player do frodo experimental e volta para o app quando o spotify recusa ([384af4d](https://github.com/matheusjurkovich/frodo/commit/384af4df0c4176d75cf3d6ad0db64ddb5c0acd80))
* player do frodo pelo spotify soloist oficial com a web api ([bfa73d2](https://github.com/matheusjurkovich/frodo/commit/bfa73d2ed6b957f12d247ec0a9bd08a0c8523653))
* regra pura das respostas do spotify ([08c91ad](https://github.com/matheusjurkovich/frodo/commit/08c91adfb330c801dd5c4b9c4b46ef0a557111dd))
* serviço do spotify ([24db8cc](https://github.com/matheusjurkovich/frodo/commit/24db8cc864b4c0a495a1267d46473beed6ff939c))


### Correções

* aba e configurações do spotify seguem o design system ([872c36e](https://github.com/matheusjurkovich/frodo/commit/872c36e24a500ed9af121e4cfa637e1fc18bfd9b))
* campo da chave do soloist mostra bolinhas quando já há chave salva ([fa3bd5e](https://github.com/matheusjurkovich/frodo/commit/fa3bd5eaee35e3038daa9774e751888897762c94))
* play usa o app do spotify já aberto e acha o app instalado por snap ([87e4157](https://github.com/matheusjurkovich/frodo/commit/87e4157088d2c71e19ab4e10e484519db3a54fd4))
* player do spotify responde na hora ao tocar, pausar e mudar o volume ([0e5acc4](https://github.com/matheusjurkovich/frodo/commit/0e5acc48e753093ab4ea08b42ddcb47d8cecf5bd))
* player pelo chrome pede reconectar sem abrir o chrome e gasta menos memória ([c4774ab](https://github.com/matheusjurkovich/frodo/commit/c4774ab9dec23140afde1a922f99da22b5ae149a))
* tocar no spotify só termina quando a música certa está tocando ([20c9f1e](https://github.com/matheusjurkovich/frodo/commit/20c9f1e2d81ade86769a27229d11aa85ca0b1a87))

## [1.6.0](https://github.com/matheusjurkovich/frodo/compare/linux-v1.5.1...linux-v1.6.0) (2026-12-01)


### Novidades

* atalho para alternar entre pílula e lingueta ([57606a9](https://github.com/matheusjurkovich/frodo/commit/57606a9e8a782ee792864649ba5e4d6bd9463c8d))
* clicar na notificação da pílula abre o app dela ([8cb70a3](https://github.com/matheusjurkovich/frodo/commit/8cb70a3c448b40e174e127a4d025cb7756c21878))
* notificação abre o app, programas em segundo plano, carregamento e alertas de bateria ([d88d98c](https://github.com/matheusjurkovich/frodo/commit/d88d98c214594197a0520560708b2063401866b6))


### Correções

* aviso de bateria carregada toca uma vez só enquanto está na tomada ([1f73af2](https://github.com/matheusjurkovich/frodo/commit/1f73af2d30eac562475f8d2b1dbb487010e33646))
* bateria carregada não avisa ao entrar na sessão já na tomada ([028416e](https://github.com/matheusjurkovich/frodo/commit/028416e1079b4c68cf1f3798bf442b76e46f6d11))
* bateria carregada usa o carregador do upower para saber se está na tomada ([9ae31c4](https://github.com/matheusjurkovich/frodo/commit/9ae31c4332315892de48f393321b1d332ca286a4))
* linhas das configurações sem fundo próprio no fosco e no translúcido ([d96e07e](https://github.com/matheusjurkovich/frodo/commit/d96e07ed97baa9a7dab272d2d422b095d5931f45))
* notificação transitória interceptada some depois do pedido de banner ([7e09ff9](https://github.com/matheusjurkovich/frodo/commit/7e09ff9689b2bf059e05f19ab02df7d8b2553514))
* programas em segundo plano acham qualquer app lançado pelo gnome ([1019ee4](https://github.com/matheusjurkovich/frodo/commit/1019ee44c15bc409503be26d8dbecdb871079585))
* seletor de atividade da ia do tamanho das opções ([778b058](https://github.com/matheusjurkovich/frodo/commit/778b058d1fe822ad21e4a439417dcda1825e6706))
* seletor de atividade da ia nas configurações da pílula sem texto cortado ([6fcfdfa](https://github.com/matheusjurkovich/frodo/commit/6fcfdfa6a323666beb5fcd730cc38a3e5d0eac0c))

## [1.5.1](https://github.com/matheusjurkovich/frodo/compare/linux-v1.5.0...linux-v1.5.1) (2026-11-27)


### Correções

* vidro do fosco e do translúcido com estado, contraste e cobertura ([ef19893](https://github.com/matheusjurkovich/frodo/commit/ef198936c6d8cbc7350e8121051b95cf7d1014a3))

## [1.5.0](https://github.com/matheusjurkovich/frodo/compare/linux-v1.4.1...linux-v1.5.0) (2026-11-27)


### Novidades

* aba geral segue o layout do canvas ([34a5699](https://github.com/matheusjurkovich/frodo/commit/34a569999e9d365e382c1f19a00f4f085f4a5119))
* aba github com pull requests e alertas ([f72a2f9](https://github.com/matheusjurkovich/frodo/commit/f72a2f937699d047b7ff599f39f3d6a19ef69202))
* abas mostram só o ícone, com o nome na selecionada ([e93e47d](https://github.com/matheusjurkovich/frodo/commit/e93e47db17d88b62d7115efe0beca3ecaed1b415))
* alertas do github na pílula e nas notificações ([e8254b3](https://github.com/matheusjurkovich/frodo/commit/e8254b3dc632e1ea5cd31e86b0c8af75f58044e5))
* atalhos para permitir e negar o pedido da pílula ([ea51659](https://github.com/matheusjurkovich/frodo/commit/ea516598b12a6f7b1858854b631a805b24f41125))
* avisos de falha nas abas com a ação que resolve ([4d44de8](https://github.com/matheusjurkovich/frodo/commit/4d44de8add82a09d8ffca506bbcea29eab146bb0))
* chaves de configuração do github ([cf7e9ab](https://github.com/matheusjurkovich/frodo/commit/cf7e9ab9e68a2e0ddf9399ef80c194e694dc9216))
* clique na falha abre a aba que resolve ([21d2e0d](https://github.com/matheusjurkovich/frodo/commit/21d2e0d84f39fafdfdc42fdd38741bb99985bae7))
* componente de aviso de falha e lançador de terminal ([805bf55](https://github.com/matheusjurkovich/frodo/commit/805bf55115b5d01f4a6e75e9298ec32764e35aab))
* configurações do github ([136efe8](https://github.com/matheusjurkovich/frodo/commit/136efe8dd7c11d5410bad5e65039c5831755221f))
* confirmação na pílula depois de permitir ou negar ([78427bd](https://github.com/matheusjurkovich/frodo/commit/78427bda57d5df45b6132f1a745ccca069b3cf18))
* contador da fila no estado da pílula ([ff54538](https://github.com/matheusjurkovich/frodo/commit/ff54538aa9d74a6a1d3ecb0ebb10bfc9e3acb10b))
* design system no DESIGN.md com tokens verificados no check ([4e622f1](https://github.com/matheusjurkovich/frodo/commit/4e622f1626e2ced1bbfbbb42c8bd7ae54573947d))
* diff de alertas dos pull requests ([a20b4de](https://github.com/matheusjurkovich/frodo/commit/a20b4de4936466ee90e93ab61dfeeea055d45bc3))
* estado de falha na pílula para github e hook ([84a0a31](https://github.com/matheusjurkovich/frodo/commit/84a0a31b8cdfd18176e8d610a47cd0c8517c754d))
* falha da agenda pelas contas online do gnome ([8603c90](https://github.com/matheusjurkovich/frodo/commit/8603c90648765a0257079eb6719a6cfabb93f1c2))
* falha de wi-fi pelo networkmanager ([5c8a8a3](https://github.com/matheusjurkovich/frodo/commit/5c8a8a3bda8f7ba36db6ff19576c03e10226021e))
* nova prioridade da pílula e pedido de permissão fixo até decidir ([677ad34](https://github.com/matheusjurkovich/frodo/commit/677ad34624e7be11e19b1e260cb9e3eaa7ec3253))
* pedido de permissão guarda a entrada e mostra o resumo ([b4cb517](https://github.com/matheusjurkovich/frodo/commit/b4cb517ded10075e8123389e912a85ab11d86db1))
* regra pura dos pull requests do github ([cb42fb6](https://github.com/matheusjurkovich/frodo/commit/cb42fb6ac05ab511160c91e82c763e852352ce7d))
* serviço do github com token do gh e poll pela api graphql ([177bfa2](https://github.com/matheusjurkovich/frodo/commit/177bfa206d5f63429eee7f1fb67ea39a65f213a1))
* telas seguem o canvas de design ([537fb2e](https://github.com/matheusjurkovich/frodo/commit/537fb2e6628c8caae778f60b9c024adf8662a950))
* trava de 600 ms no permitir depois da abertura pelo hover ([5d2038e](https://github.com/matheusjurkovich/frodo/commit/5d2038efd8e6710bb93a22103b48c3dbab91f6d5))
* visual novo dos estados da pílula e do repouso ([d621881](https://github.com/matheusjurkovich/frodo/commit/d621881d5a716cfad5b72104a2a9aecfb01de641))


### Correções

* abrir ou fechar a ilha mantém o pedido de permissão e a confirmação ([40f4a62](https://github.com/matheusjurkovich/frodo/commit/40f4a626b66795a6016bac1a92c77e0867ee6463))
* anel de cota mantém o período no texto ([af90cf4](https://github.com/matheusjurkovich/frodo/commit/af90cf49a4e68edfd1968cfa20610041c36d0ea4))
* animações da ilha sem pulo nem quique ([e10669a](https://github.com/matheusjurkovich/frodo/commit/e10669a49f233e41db77340051cd0994ba0e3ba4))
* atalhos de permitir e negar não agem durante a espiada da hora ([10d124e](https://github.com/matheusjurkovich/frodo/commit/10d124e2994600c02fdb5ffcda2714c02e6aa329))
* aviso do hook na aba ia mostra quando a instalação falha ([3f68325](https://github.com/matheusjurkovich/frodo/commit/3f6832583a7fe60faad57df31b069ef9f416432c))
* centraliza a ficha da fila na pílula vertical ([e7a8008](https://github.com/matheusjurkovich/frodo/commit/e7a800896b3f47fa18ca5622316164f31a452e6e))
* confirmação da decisão aparece sobre janela maximizada e tela cheia ([6c19b98](https://github.com/matheusjurkovich/frodo/commit/6c19b98e273df48fe68037a1a7f011afd4b7b0a5))
* confirmação da decisão não fica escondida pela sessão ainda esperando ([45b3f97](https://github.com/matheusjurkovich/frodo/commit/45b3f97c1aa2e930af4648107af5fa4b750e7c35))
* correções da revisão da integração com o github ([da11c0f](https://github.com/matheusjurkovich/frodo/commit/da11c0ffc0cad216d6448394912137c76672f728))
* estados de carregando, erro e sem conexão na aba github ([fe59aa0](https://github.com/matheusjurkovich/frodo/commit/fe59aa045442d364ce71503b8bc37543e596a4f3))
* falha da agenda não liga o goa-daemon sozinho ([ae6f93e](https://github.com/matheusjurkovich/frodo/commit/ae6f93e9cb92096337001a4a3f7bccf1e2dee5f4))
* falha de wi-fi só some ao conectar, desligar ou esquecer, e o aviso diz o motivo ([e457f5d](https://github.com/matheusjurkovich/frodo/commit/e457f5d3f2f3b76946f479d84715c85279ed5dcf))
* falha do github sai sozinha e não volta a piscar ao atualizar ([2780f0e](https://github.com/matheusjurkovich/frodo/commit/2780f0e2d577f3bb91d260f19838a8d08e7c99c0))
* ficha da fila atualiza quando um item é trocado por outro do mesmo tipo ([89f9319](https://github.com/matheusjurkovich/frodo/commit/89f9319e3943b068c43b1d9eb256768ba1d3fd5f))
* hook ausente rechecado quando a pasta do claude surge depois ([057b9e9](https://github.com/matheusjurkovich/frodo/commit/057b9e96241a5368449a75c8cce9df1de47217cf))
* testa o evento decided e tira o fallback de projeto ([505dd14](https://github.com/matheusjurkovich/frodo/commit/505dd14396a01d41aceffeceedb49ed8ce68e9f0))
* texto de negado sem sessão fala só da ia ([c3ba515](https://github.com/matheusjurkovich/frodo/commit/c3ba515345199ce359b215ec565e082321fbcbfa))
* wi-fi retry no adaptador que falhou e limpa ao esquecer a rede ([e8b9d8a](https://github.com/matheusjurkovich/frodo/commit/e8b9d8a18b3f5bd3ec0144c94c070121a7e9411d))

## [1.4.1](https://github.com/matheusjurkovich/frodo/compare/linux-v1.4.0...linux-v1.4.1) (2026-11-12)


### Correções

* ilha aberta não some ao mudar barra superior ou monitores ([f5b79f3](https://github.com/matheusjurkovich/frodo/commit/f5b79f38f62de7bb4f4b04dcab3bb62c293fad66))
* sem St-CRITICAL na sparkline e sem acesso a ator destruído no desligar do shell ([a84e0e4](https://github.com/matheusjurkovich/frodo/commit/a84e0e4d63547969597a3e8b297dffcc62b29cbf))

## [1.4.0](https://github.com/matheusjurkovich/frodo/compare/linux-v1.3.0...linux-v1.4.0) (2026-11-05)


### Novidades

* aba mixer de volume por app e correções de layout da ilha ([62c95f6](https://github.com/matheusjurkovich/frodo/commit/62c95f6f004b24fadfec858eb2b2b3aa5faca05f))


### Correções

* aba desempenho não enche o journal com GLib-GIO-CRITICAL ([fb3d48c](https://github.com/matheusjurkovich/frodo/commit/fb3d48ccb73ae4da87fc709c12be84d060e1a6bb))
* captura de atalho cancela ao sair da seção e ilha fecha sem animar ao desligar ([7ae40e5](https://github.com/matheusjurkovich/frodo/commit/7ae40e5b9891153c8892e22c451a51a971d7d0a9))

## [1.3.0](https://github.com/matheusjurkovich/frodo/compare/linux-v1.2.0...linux-v1.3.0) (2026-10-30)


### Novidades

* alertas de cota em 80% e 95% e de renovação ([406387c](https://github.com/matheusjurkovich/frodo/commit/406387cf6e3d424e44f80bd021fc0626ba8b8031))
* atividade da ia na pílula sempre, ao mudar ou nunca ([ab1a333](https://github.com/matheusjurkovich/frodo/commit/ab1a333757996e667f32c4885b715f01b54c7fcb))
* instalação em um comando com get.sh ([47b77f1](https://github.com/matheusjurkovich/frodo/commit/47b77f15336d6643227039f55adba3d8a3696ff2))
* notificação pronto quando a ia termina ([906f6db](https://github.com/matheusjurkovich/frodo/commit/906f6db2b3de379e88c97605982abdd0891dd5e8))
* opção de ram em porcentagem na pílula ([8742514](https://github.com/matheusjurkovich/frodo/commit/8742514c19236bda049c431f011da881a323c541))
* pronto e avisos de cota saem com o ícone e o nome do assistente ([3553559](https://github.com/matheusjurkovich/frodo/commit/3553559a539bb68233fd0d489105b53a9b00debf))


### Correções

* ilha não treme quando a pílula muda com ela aberta ([2b79e08](https://github.com/matheusjurkovich/frodo/commit/2b79e083881903224579dad7f90fd97da6c19fad))
* pílula não trava ao trocar o modo da ia e a cota do claude não repete aviso ([698d085](https://github.com/matheusjurkovich/frodo/commit/698d085a54952bb558cc69e0321439ce811a533e))

## [1.2.0](https://github.com/matheusjurkovich/frodo/compare/linux-v1.1.0...linux-v1.2.0) (2026-10-29)


### Novidades

* notificação de memória alta ([c3d5649](https://github.com/matheusjurkovich/frodo/commit/c3d56493bbdb58bfeedb902e2a6c1fb7faafd0fb))
* opção sempre à mostra mantém a pílula sem lingueta ([017eddb](https://github.com/matheusjurkovich/frodo/commit/017eddb86dac9a4393760e1457fbacc4f0fbba18))
* pílula e lingueta somem em tela cheia, exceto para aprovar ([141967b](https://github.com/matheusjurkovich/frodo/commit/141967b7f7c398a836469179d555da313ee4cdad))
* switches animam a bolinha e a cor ([43a0e3a](https://github.com/matheusjurkovich/frodo/commit/43a0e3a8b952cbe161ae272a13327f3ba97ce11c))


### Correções

* botão entrar do meet volta depois que o evolution reinicia ([2a6298b](https://github.com/matheusjurkovich/frodo/commit/2a6298be0fabcb61a50f680e7a5cf8e3a996802c))
* notificação fica 5 s na pílula ([5552a2d](https://github.com/matheusjurkovich/frodo/commit/5552a2d682c60f0d57b380b6ae289fb32c0851a6))
* notificações recebidas com a tela bloqueada não saem mais pelo banner do gnome ([a519e71](https://github.com/matheusjurkovich/frodo/commit/a519e71df4fc785f54d33f5b3f8a7feea3857c76))

## [1.1.0](https://github.com/matheusjurkovich/frodo/compare/linux-v1.0.0...linux-v1.1.0) (2026-10-29)


### Novidades

* aba desempenho com cpu, memória, gpu, disco e processos ([f0d5433](https://github.com/matheusjurkovich/frodo/commit/f0d5433f16613092042a3735be6ff87a48312142))
* arrastar mostra o item segurado e o lugar pontilhado onde ele vai cair ([2706563](https://github.com/matheusjurkovich/frodo/commit/27065633d9904082a38f10948cccae8a5ac8384b))
* arrastar para reordenar itens da pílula e abas ([17d008c](https://github.com/matheusjurkovich/frodo/commit/17d008c03139423f99b20f31da02062d62869543))
* botão entrar na pílula de reunião com link do meet ([5f8684f](https://github.com/matheusjurkovich/frodo/commit/5f8684fd8c7c41ffd8f23544878506e40ddfe244))
* hora volta de tempos em tempos na pílula em tela cheia ([498b6a9](https://github.com/matheusjurkovich/frodo/commit/498b6a99e2f8d79d10c078e831d9ba4c83e0a773))
* prévia da pílula em configurações ([3bc24d6](https://github.com/matheusjurkovich/frodo/commit/3bc24d6ec416d099d8851f3ceb501a379bf50a01))
* tile de estilo escuro na geral ([e4fd715](https://github.com/matheusjurkovich/frodo/commit/e4fd715cafc67198356a1c1f9560bc33430bc254))


### Correções

* ilha abre com o conteúdo junto do fundo e sem emprestar abas escondidas ([80078d6](https://github.com/matheusjurkovich/frodo/commit/80078d67c760c244aacae4a637f1e40cee83d6e5))
* ilha não fecha ao arrastar item ou aba nas configurações ([607a2f4](https://github.com/matheusjurkovich/frodo/commit/607a2f40887b0ff1949a63ed9cd0df2a1108aafb))
* prévia da pílula não acessa ator já destruído ao desligar ([c896646](https://github.com/matheusjurkovich/frodo/commit/c896646bbcb53aea3639433964acc92734952583))

## 1.0.0 (2026-10-28)


### Novidades

* releases automáticas com zip pronto para o extensions.gnome.org ([d281520](https://github.com/matheusjurkovich/frodo/commit/d281520250dd521bc69f15b5223132148dec00d5))


### Correções

* changelog do release-please fora do prettier e merge sem squash documentado ([a210777](https://github.com/matheusjurkovich/frodo/commit/a21077790f22bfd651bce5897c764e8e2800a2f4))
* pílula só reaparece no fim do fechamento da ilha ([b72fb91](https://github.com/matheusjurkovich/frodo/commit/b72fb9125ed3a439498c845f0d9063732cc0315c))
