# Vitrine no README

Melhorar como o Frodo é apresentado: quem abre o repositório entende em segundos o que ele faz, vê a pílula em ação e instala. Público:
o do `PRODUCT.md`, devs no GNOME 50 ou no macOS que usam Claude Code, Codex e Gemini CLI.

## O que está ruim hoje

- A demo tem 30 s e não mostra o pedido de permissão, o GitHub nem o Spotify. O Desempenho aparece nela sem CPU e com a lista carregando.
- Na aba IA das imagens, Claude e Gemini estão "Sem dados de cota".
- "Leve, sem processo extra" e "só mostra o que pede ação" estão no `PRODUCT.md`, não no README.
- O guia do Linux manda colar um JSON longo para ligar o hook, e só depois cita o botão "Instalar hook", que faz o mesmo.
- O guia do Linux tem 6.400 palavras e mistura uso com desenvolvimento.
- A descrição do repositório não cita macOS, Codex nem Gemini, e não há imagem de compartilhamento.

## Caminhos

1. **Vitrine no README (escolhido).** O README da raiz apresenta, o guia do Linux ensina a usar, o desenvolvimento vai para outro arquivo, e
   o script de capturas refaz a demo e as imagens. Tudo fica num lugar só; o visual se limita ao que o GitHub renderiza.
2. **Site no GitHub Pages.** Visual livre, mas é um segundo lugar para manter, e quem chega pelo GitHub vê o README primeiro.
3. **Só reescrever o README da raiz.** Mais rápido, mas as imagens e o guia do Linux continuam com os problemas acima.

## Decidido com o dono

- README em português, com um parágrafo em inglês no topo que avisa que a interface é só em pt-BR.
- Caminho 1.

## Como fica

### `README.md` da raiz, nesta ordem

1. Nome, frase de apresentação e parágrafo em inglês.
2. Demo.
3. Três diferenciais: leve, só o que importa, tudo na ilha. O texto diz que "sem processo extra" vale para o Linux e que o player
   opcional do Spotify é a exceção. Sem número de RAM, porque não há medição publicada.
4. Instalar: um comando no Linux, `.dmg` no macOS, e o passo seguinte (Configurações › IA › Instalar hook). No macOS, o botão do Claude
   Code copia o bloco e a pessoa ainda cola no `settings.json`; o texto diz isso.
5. Conheça: quatro imagens com uma frase cada (IA, GitHub, Geral e Calendário).
6. Linux e macOS: requisitos e o que muda entre os dois, com link para cada guia.
7. Contribuindo: estrutura, tags de release e regras, resumidas, com links.
8. Licença e créditos.

### `linux/README.md`

Só uso. "Sessões do Claude Code" começa pelo botão "Instalar hook"; o bloco JSON continua, recolhido, como alternativa manual. As
seções que ficam mantêm o título, para não quebrar links.

### `linux/CONTRIBUTING.md` (novo)

Recebe, sem reescrever, "Do código-fonte", "Scripts", "Imagens" e "Estrutura", mais os detalhes internos do hook (arquivos em
`$XDG_RUNTIME_DIR/frodo`). `linux/CLAUDE.md` e o `CLAUDE.md` da raiz passam a apontar para ele.

### Demo e imagens (`linux/tools/screenshots/`)

- Roteiro de uns 15 s: pílula em repouso, pedido de permissão do Claude, Permitir uma vez, confirmação, ilha aberta na aba IA, aba GitHub,
  ilha fechada. O GIF fica em até 2 MB.
- Cota do Claude: o `probe` desvia `api.anthropic.com` para o servidor falso local, com credencial de exemplo no `HOME` temporário. O
  desvio não toca no código da extensão. A memória da máquina também é trocada por um valor de exemplo.
- Cota do Gemini: arquivos de sessão de exemplo em `~/.gemini/tmp` do mesmo `HOME`.
- `linux/docs/social.png`, 1280×640, tirada pelo mesmo script com a ilha aberta na aba IA.
- As imagens saem de `npm run screenshots`; nenhuma é editada à mão. Entram no commit só as que mudaram: demo, aba IA, pílula em repouso,
  pílula com o Claude trabalhando e `social.png`.

### Página do GitHub

Depois do merge:

- **Descrição:** "Dynamic island para GNOME Shell 50 e macOS: aprove pedidos do Claude Code e do Codex, veja cotas de IA e controle o
  sistema pela pílula."
- **Tópicos:** `dynamic-island`, `gnome-shell-extension`, `gnome-extension`, `macos`, `claude-code`, `codex`, `gemini-cli`, `ai-usage`.
  Saem `macos-extension` e `resource-monitor`.
- **Imagem de compartilhamento:** o GitHub não tem API para isso; o dono envia `social.png` em Settings › Social preview.

A `description` do `linux/metadata.json` passa a dizer o mesmo que a do repositório, só com a parte do Linux.

## Achado no caminho

As capturas mostraram dois defeitos da extensão, corrigidos aqui com teste. São as únicas mudanças em `linux/src/`:

- **"Hook do Claude ausente" com o hook instalado.** Na primeira ativação, o Frodo procurava o hook antes de descobrir os perfis do Claude e
  só olhava de novo 30 s depois. A checagem agora se repete quando os perfis mudam.
- **Passo do Claude retido depois de sair da pílula.** Aberta durante um passo, a ilha escondia os passos seguintes daquela sessão; e um
  pedido de permissão no meio de um passo trazia o passo antigo de volta depois da decisão. O passo agora só fica retido enquanto está na
  pílula. O macOS tem o mesmo defeito, corrigido em PR próprio.

## Fora

- Publicar no extensions.gnome.org: vem depois e reaproveita os textos e as imagens.
- Site, README completo em inglês e tradução da interface.
- Imagem da aba Spotify: ela exige conta conectada e chaveiro, que o shell isolado das capturas não tem.
- Imagens novas do macOS e mudança no `macos/README.md`.

## Pronto quando

- `npm run screenshots` roda sem erro do Frodo no log, e a demo e as imagens foram conferidas uma a uma: nenhuma cota vazia, nenhum card
  carregando.
- `npm run check` passa.
- Todo link relativo e toda âncora dos arquivos mexidos funcionam.
- Nada do guia do Linux se perdeu: cada seção que saiu está no `linux/CONTRIBUTING.md`.

## Por conta de quem constrói

Texto final das frases, tempos exatos do roteiro da demo e largura do GIF, desde que caiba no limite.
