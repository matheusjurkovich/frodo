# Site em sete idiomas

A landing page (`site/`) passa a existir em inglês, português, espanhol, japonês, alemão, francês e coreano, os mesmos idiomas da extensão.
Complementa a `2026-12-31-landing-page-design.md`, que deixou os idiomas para depois da tradução do app.

## Por quê

Quem chega pela página do extensions.gnome.org vem do mundo todo, e a página publicada só existe em português. (O motivo é leitura minha; o dono
não corrigiu.)

## Decidido com o dono

- Sete idiomas.
- Inglês em `/frodo/`; os outros em `/frodo/pt/`, `/es/`, `/ja/`, `/de/`, `/fr/` e `/ko/`.
- Quem abre a raiz pela primeira vez vai para o idioma do navegador. O seletor no topo troca, e a escolha fica guardada.
- Um arquivo de textos por idioma e um HTML só. O build monta as páginas e falha se faltar tradução.
- Pílula e ilha mostram os textos do app em cada idioma.
- As páginas que não são em português avisam que o app do macOS é só em português.

## Fracasso seria

- Página que promete um idioma que a extensão instalada não fala. O site só entra na `master` depois da release da extensão com os sete.
- Pílula ou ilha com texto cortado, ou frase que estoura a tela a 390 px.
- Quebra de linha no meio de uma palavra em japonês ou coreano.
- Quem escolheu inglês ser mandado de volta para o idioma do navegador.

## Caminhos

1. **Uma página estática por idioma, montada pelo build (escolhido).** Funciona sem JavaScript, e o Google e a prévia de link veem cada
   idioma. Custo: o `index.html` vira modelo, com chaves no lugar do texto.
2. **Trocar o texto por JavaScript numa página só.** Menos arquivos, mas sem JavaScript, na busca e na prévia só existe um idioma.
3. **Sete HTML escritos à mão.** Nenhum build novo, mas 660 linhas repetidas sete vezes divergem em silêncio.

## Como fica

| Caminho                  | Papel                                                                           |
| ------------------------ | ------------------------------------------------------------------------------- |
| `site/index.html`        | Modelo: estrutura e `{{area.chave}}` no lugar de cada texto                     |
| `site/i18n/<idioma>.js`  | O que é só da página: frases, instalação, dados de exemplo                      |
| `site/app-texts.js`      | Os textos do app, lidos de `linux/src/shared/i18n/` na hora do build            |
| `site/i18n/languages.js` | Código, nome e pasta de cada idioma, e a regra de qual abrir na primeira visita |
| `site/build.mjs`         | Monta uma página por idioma; recusa chave que falta, sobra ou ficou sem uso     |
| `site/tests/`            | Tudo que hoje se confere em uma página passa a valer para as sete               |

- **Textos do app:** o desenho aprovado copiava esses textos e comparava com um teste. O Node lê o catálogo TypeScript da extensão sem
  dependência, então o build usa o original: "48 faixas", "há 13 min" e "Qui, 31 dez" saem das mesmas funções do app.
- **Primeira visita:** só na raiz e só sem escolha guardada. Percorre `navigator.languages` e usa o primeiro idioma que o Frodo fala; sem
  nenhum, fica em inglês. É a regra da extensão. Links para `/pt/` ou `/ja/` abrem o que dizem, sem desvio.
- **Seletor:** no topo, entre GitHub e Instalar. Mostra o código do idioma; aberto, lista os sete nomes, cada um no próprio idioma. São links,
  então funciona sem JavaScript.
- **Busca:** cada página tem `lang`, `canonical`, `og:locale` e a lista `hreflang` das outras, com a raiz como `x-default`.
- **Textos do JavaScript** (faixas, cores, Copiar, Pausar) saem da própria página, num bloco JSON.
- **Dados de exemplo** (músicas, playlists, reunião, títulos de PR) são traduzidos. Nenhum artista é real.
- **Hora e data** no formato da extensão em cada idioma: "Thu, Dec 31", "12月31日(木)". A hora fica em 24 h em todos.

## Letra em japonês e coreano

A Google Sans Flex do site não tem esses caracteres, e uma fonte com eles passaria muito dos 300 KB. As letras japonesas e coreanas usam a fonte do
sistema; números e palavras latinas seguem na Google Sans Flex.

As frases animam palavra por palavra, separando no espaço. Japonês não tem espaço, então o texto marca com `<wbr>` onde a linha pode quebrar.

## Peso

O limite de 300 KB é por página aberta: o que é comum mais o HTML daquele idioma.

## Fica com quem constrói

Nomes das chaves, redação das traduções dentro dos termos da `2026-12-31-idiomas-design.md`, e ajuste de tamanho onde um idioma não couber.

## Fora do escopo

- Imagem de compartilhamento por idioma. Ela é uma captura do app em português e muda no PR das imagens da documentação.
- Manter a cena ao trocar de idioma: a página nova abre no começo.
- Revisão por falantes nativos.
