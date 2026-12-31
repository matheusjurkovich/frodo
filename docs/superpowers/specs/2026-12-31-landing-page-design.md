# Landing page

Uma página que apresenta o Frodo em menos de um minuto: a pessoa vê a pílula reagir, vê a ilha aberta e sai com o comando de instalação.
Público: o do `PRODUCT.md`, devs no GNOME 50 ou no macOS que usam Claude Code, Codex e Gemini CLI.

Prévia aprovada: <https://claude.ai/artifact/N6TqM3rPnxg2Xq6GPZwR4Q> (privada). Ela é descartável: o código final é escrito de novo a partir desta spec.

## Decidido com o dono

- Animada, com transições suaves, minimalista e moderna.
- Estilos Frase e Forma juntos numa página só. Camadas fica de fora.
- Aparecem o player do Spotify e o conflito de PR.
- Letra Arredondada (Google Sans Flex, `ROND` 100). As fontes da primeira rodada foram recusadas por serem "chapadas e cruas".

## A ideia

Uma única forma preta atravessa a página. Ela começa como pílula dentro de uma frase, salta para a frase seguinte, cresce até virar a ilha
aberta e termina ocupando a tela inteira com a instalação. A cor do fundo é a do estado mostrado e se espalha a partir da pílula.

## Cenas, nesta ordem

| Cena     | Forma                             | Texto                                                        | Fundo          |
| -------- | --------------------------------- | ------------------------------------------------------------ | -------------- |
| Pedido   | `git push`, Negar, Permitir       | O Claude quer rodar … e espera só a sua resposta.            | âmbar          |
| Conflito | `frodo#42 está com conflito`, Ver | Conflito no PR? … O aviso vem até você.                      | vermelho claro |
| Música   | capa, faixa, pausar               | E a trilha sonora? … Pausa aqui, sem caçar a aba.            | verde          |
| Reunião  | Daily do time, Entrar             | Reunião chegando? … e você entra daqui mesmo.                | azul           |
| Cotas    | Claude, barra, 5 h 38%            | Quanto ainda dá para pedir? … e sem surpresa.                | cor do Claude  |
| Silêncio | repouso                           | Nada para decidir? … e silêncio.                             | cinza claro    |
| IA       | ilha aberta                       | Aberta, ela vira uma ilha inteira                            | cinza claro    |
| GitHub   | ilha aberta, conflito se expande  | Conflito, revisão e CI numa lista só                         | cinza claro    |
| Spotify  | ilha aberta                       | Sua música toca de dentro dela                               | cinza claro    |
| Geral    | ilha aberta, seletor de cor       | E ela veste a cor do seu sistema                             | cinza claro    |
| Instalar | tela inteira                      | Letreiro Frodo, "Uma linha e a ilha é sua", comando e `.dmg` | preto          |

O que responde ao clique: Negar e Permitir uma vez (cada um com a sua frase), Ver (leva à cena GitHub), Entrar, pausar e trocar de faixa,
as abas da ilha, as cores, copiar o rebase, copiar o comando e a lista de momentos do rodapé. O que é só ilustração não é botão.

GitHub e Spotify levam uma linha dizendo que a aba é só do Linux, e o Spotify, que pede Premium. A frase do conflito mudou na revisão:
"o rebase já vem pronto" não vale no macOS.

Os dados são de exemplo e nenhum artista é real. A página não cita número de usuários, depoimento nem consumo de RAM.

## Visual

- A pílula e a ilha seguem o `DESIGN.md`: cores, raios, Ubuntu e Ubuntu Mono. Os nomes são os do app ("Modo de energia", não "Energia").
- O que é só da página (Google Sans Flex, fundos das cenas, luz do fundo, sombra tingida) entra antes no `DESIGN.md`, numa seção "Site".
- Texto em dois tons: a primeira parte da frase em `island`, a segunda mais clara, com contraste mínimo de 3:1 por ser texto grande.
- Movimento igual ao do app: só a pílula quica; ao abrir a ilha, tudo desacelera sem passar do alvo.
- Com "reduzir movimento" ligado, as cenas trocam na hora.
- Abaixo de 760 px, a ilha usa uma versão estreita, com menos colunas e texto legível, em vez de encolher a versão de 900 px.

## Caminhos

1. **HTML, CSS e JavaScript sem dependência, em `site/`, no GitHub Pages (escolhido).** A prévia já roda assim com 64 KB. Nada para
   atualizar, e o endereço `matheusjurkovich.github.io/frodo` combina com o identificador da extensão.
2. **Astro ou Vite.** Ajuda quando há várias páginas ou componentes repetidos. Para uma página, traz `node_modules` e atualizações sem ganho.
3. **Vercel.** Dá prévia por PR, mas põe mais um serviço e uma conta no caminho de um site estático.

A spec `2026-12-31-vitrine-readme-design.md` descartou um site por ser um segundo lugar para manter. Para isso não pesar, o site só
apresenta: requisitos, guias e detalhes continuam no README, e um teste compara o comando e o `.dmg` do site com os do `README.md`.

## Estrutura

| Caminho                      | Papel                                                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `site/index.html`            | Todo o texto da página. Sem JavaScript, as frases e a instalação aparecem em sequência                        |
| `site/css/`                  | `page.css` (cenas) e `island.css` (pílula e ilha)                                                             |
| `site/js/`                   | Decisão separada da cola: `scenes.js`, `spring.js` e `player.js` sem DOM; `island.js`, `stage.js` e `main.js` |
| `site/fonts/`                | `woff2` e licenças. Nenhum pedido a servidor de terceiros                                                     |
| `site/tests/`                | `node --test` para os módulos sem DOM e para o teste de comando e `.dmg`                                      |
| `site/build.mjs`             | Monta `site/dist/`: copia os arquivos e gera os ícones a partir de `shared/icons/`                            |
| `.github/workflows/site.yml` | No PR, testa e monta. Na `master`, publica. Filtra por `site/`, `shared/icons/` e `README.md`                 |

O letreiro "Frodo" vira SVG, porque é o único uso do eixo de largura: a fonte cai de 562 KB para cerca de 60 KB.

`CLAUDE.md` da raiz ganha a linha de `site/` e os comandos; `README.md` ganha o link do site.

## Pronto é

- `node --test` verde, com cada teste visto vermelho antes.
- Página com até 300 KB no primeiro carregamento, fontes incluídas.
- 60 fps no Chrome com GPU, medido como na prévia.
- Conferida em Chrome, Firefox e WebKit, em 1440, 1024 e 390 px, com teclado e com movimento reduzido.
- Sem comentários no código.

## Fora do escopo

- Inglês e espanhol. O texto fica todo no `index.html`, para traduzir depois que a tradução do app estiver pronta.
- Domínio próprio, métricas de acesso, blog e documentação.
- As abas Calendário, Notificações, Mixer, Desempenho e Áreas de trabalho.

## Depende do dono

Ligar o GitHub Pages do repositório e colocar o endereço do site na descrição dele deixam a página pública. Isso só acontece com um sim
explícito, depois do PR revisado.
