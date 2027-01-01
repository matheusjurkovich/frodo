# As traduções ficam num catálogo tipado próprio, não no gettext

[English](0011-own-translation-catalog.md)

O texto que o Frodo escreve na UI do Linux mora em `linux/src/shared/i18n/`, um arquivo TypeScript por idioma; só nomes e termos escritos igual em todos os idiomas (Spotify, Client ID, CPU) ficam no código. O tipo do catálogo sai do `en.ts`, então texto que falta em algum idioma não compila. Texto simples é uma string; frase com número ou nome é uma função, e cada idioma monta a frase inteira na própria ordem, com o próprio plural e gênero. A exceção é o grupo `native`, em que as frases são strings com o `%d` e o `%s` do GNOME. O código lê `t`, o catálogo atual, na hora de mostrar o texto, e é isso que deixa o idioma mudar na hora, sem sair da sessão.

## Opções consideradas

- **A frase em inglês como chave:** mais direta de ler no código, mas a mesma palavra em inglês pede traduções diferentes ("None" é "Nenhum" ou "Nenhuma") e plural vira caso especial.
- **Arquivos `.po` com gettext:** formato que tradutores conhecem, mas o gettext do GNOME segue o idioma da sessão inteira. Trocar só no Frodo exigiria um leitor próprio, e texto faltando só apareceria com a extensão rodando.

## Consequências

- Cada texto precisa de um nome, e quem traduz edita um `.ts`; plataformas de tradução que trabalham com `.po` não o leem.
- O compilador não vê tradução que ficou em inglês nem texto escrito fora do catálogo. O `catalogs.spec.ts` cobre a primeira; o ESLint cobre o segundo quando o texto tem letra acentuada, japonesa ou coreana. Texto solto em inglês fica para a revisão.
- Constante de módulo não pode guardar texto, porque é avaliada antes de o idioma ser conhecido, e serviço guarda o motivo ou uma função em vez da frase pronta.
- O site lê os textos da pílula e da ilha no mesmo catálogo (`site/app-texts.js`).
- O gettext continua em uso para uma coisa: perguntar ao GNOME a tradução dele de uma frase conhecida, para achar o rótulo a trocar num controle emprestado (ADR-0004).
