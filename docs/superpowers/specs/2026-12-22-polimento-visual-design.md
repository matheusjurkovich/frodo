# Polimento de design, UI e UX (Linux e canvas)

Auditoria de 22/12/2026 sobre a extensão rodando no shell headless (todas as abas, configurações, vazios, vidro, foco e hover
forçados) e sobre o canvas (https://claude.ai/artifact/Qaxnc6pbjZPvZFU6ndEDK4). Continua `2026-12-22-paridade-canvas-design.md`.
As mudanças de código que se veem entraram também no canvas, menos estados passageiros ou de erro, que só existem no código:
"Pesquisando…", "Carregando as faixas…", playlist vazia ou que o Spotify não lista, "Tocar em · Escolha um dispositivo", GitHub sem
rede ou com erro antes da primeira leitura, "Nenhum processo usando a GPU agora" e o Desempenho sem o card de GPU.

## O que estava errado de verdade

- **Teclado não funcionava na ilha.** Dentro do grab, ninguém chamava `navigate_from_event`, então Tab e setas não moviam o foco. E o
  anel de foco não aparecia em controle de fundo transparente, porque o St não desenha sombra interna sem fundo.
- **Texto mais fino que o desenhado.** O canvas usa a Ubuntu do Google Fonts; o GNOME usa a Ubuntu variável, de corte mais fino. O 500
  do sistema tem a tinta do 400 do canvas, e a hierarquia por peso sumia.
- **Pedido de permissão na pílula.** O comando era cortado em uns 30 caracteres ao lado de "Permitir uma vez", o nome da ferramenta não
  aparecia, e um clique duplo podia aprovar o pedido seguinte.
- **Textos que prometiam o que a ilha não faz** (atraso de 300 ms, "nunca recolhe com o foco dentro", aba escondida pelo atalho).

## Decisões

- **Peso:** os pesos do `DESIGN.md` são os do canvas. No `stylesheet.css`, 400 vira 500 e 500 vira 600; Mono fica em 400.
- **Foco:** controle transparente ganha `overlay-hairline` no `:focus`. `linux/tools/focus.test.js` recusa anel sem fundo.
- **Teclado segura a ilha:** aberta por clique ou atalho, com o foco num controle, "Recolher sozinha" não fecha. Aberta por hover,
  continua fechando logo, porque ali não há grab.
- **Fim da rolagem:** sem barra, a página esmaece nos últimos 24px.
- **Trava de clique:** os 600 ms do `AllowGuard` valem também na pílula, contados de quando o pedido aparece, muda de lugar ou volta a
  ficar à vista (a ilha fechou, a espiada da hora acabou), não a cada passo de outra sessão.
- **Comando inteiro:** a pílula cresce até quatro linhas (120 caracteres). Acima disso, a aba IA mostra tudo.
- **Destaque escasso no GitHub sem login:** o botão principal entra pelo terminal; as configurações ficam como `control`.

## Fora

- Card de som com dois sliders: as linhas dividem a altura do card também no canvas; juntar no centro não resolve o deslocamento ao abrir
  "Mais ajustes".
- macOS: a pílula do Mac segue o PR https://github.com/matheusjurkovich/frodo/pull/71. Depois dele, faltam lá o nome da ferramenta e o
  comando em mais de uma linha no pedido, a trava de 600 ms e os textos novos.
