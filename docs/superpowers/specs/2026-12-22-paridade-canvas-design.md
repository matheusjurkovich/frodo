# Paridade com o canvas "Dynamic Island Ubuntu", segunda rodada (Linux)

Comparação de 22/12/2026 entre o canvas (https://claude.ai/artifact/Qaxnc6pbjZPvZFU6ndEDK4), o `DESIGN.md` e a extensão rodando no
shell headless, com os mesmos dados nos dois lados. Continua `2026-11-27-paridade-canvas-design.md`.

## Regra de desempate

1. O `DESIGN.md` vale sobre os dois.
2. Recurso ou texto que só o código tem: muda o canvas.
3. Visual mais correto no canvas (cor de estado, hierarquia, formato pt-BR): muda o código.
4. Recurso desenhado e não construído: fica no canvas com "(proposta)" no título.

## Decisões

- **Pílula:** a borda, o círculo e a segunda linha seguem a família do estado (perigo, aviso, info, ok). Ação tem 36px, a confirmação
  cabe numa linha e Mono fica só no comando do pedido de permissão e na confirmação dele. Itens de repouso em 12px, hora e data em 14px.
- **Contadores das abas:** âmbar na IA (sessões esperando), vermelho no GitHub, cinza nas Notificações.
- **Pedido de permissão na aba IA:** aparece na linha da sessão, mesmo fechada, com o comando inteiro. Ferramenta MCP ou sem campo
  conhecido mostra a entrada em JSON, nunca a descrição escrita pela IA. Permitir e Negar ficam travados por 600 ms sempre que a lista
  muda de lugar (`AllowGuard`), para um clique duplo não decidir o pedido de outra sessão.
- **Destaque escasso:** barras de Desempenho, status "Trabalhando" e tempo da pílula saem do destaque e viram cinza.
- **Slider:** a parte vazia é `track-strong`, não branca.
- **Filtros** (`.frodo-filters`): a pílula selecionada continua branca nos dois lados, e o `DESIGN.md` passa a descrever isso.
- **Tracejado:** o St desenha `dashed` contínuo; "Adicionar" usa borda contínua e só a área vazia de arrastar é tracejada (Cairo).

## Propostas que seguem só no canvas

Contagem de 10 s ao desligar com aviso de sessões de IA, "Permitir sempre…", Interromper com confirmação, Desfazer do Limpar tudo,
squash e merge pela ilha e o cartão de reunião com plataforma e participantes.

## Falta

- macOS: a pílula acompanha esta rodada em https://github.com/matheusjurkovich/frodo/pull/71. Ainda diferem o botão "Aprovar" da
  aba IA, os itens de repouso em 14 pt e a música sem capa. Os ícones de player em `shared/icons/` valem para as duas plataformas.
