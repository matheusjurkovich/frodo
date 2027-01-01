# DESIGN.md é a fonte dos tokens, verificada por teste nas duas plataformas

[English](0007-verified-design-tokens.md)

Cor, tamanho de fonte e raio só existem no frontmatter do `DESIGN.md`, e é isso que os testes conferem. No Linux a cor só aparece no `stylesheet.css` (desenho em Cairo lê do tema) e `tools/design-tokens.test.sh` recusa valor fora do `DESIGN.md`; no macOS só em `Theme.swift`, conferido por `DesignTokensTests`. Valor novo entra primeiro no `DESIGN.md`. O destaque é sempre o accent do sistema.

Com duas implementações de UI (ADR-0001), sem um contrato verificado as plataformas divergem em silêncio.
