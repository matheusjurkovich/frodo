# No macOS, a ilha é um painel de tamanho fixo com a forma animada por dentro

[English](0009-macos-island-in-a-fixed-panel.md)

O `NSPanel` tem o tamanho máximo da ilha mais a margem do quique e nunca muda de frame; a forma é animada pelo SwiftUI e o `hitTest` deixa o clique atravessar fora dela. A regra saiu dos spikes do macOS (registrada em `macos/CLAUDE.md`, "Panel and hover"); o motivo exato de descartar a animação do frame não ficou escrito.

## Consequências

- Controles nativos do AppKit (`Toggle`, `Slider`, `Stepper`) não recebem clique nesse painel, por isso existem `FrodoSwitch`, `FrodoSlider`, `FrodoStepper` e `FrodoCheckbox`, por gesto.
- O hover é feito com `NSTrackingArea` para abrir e conferência por timer para fechar (`HoverIntent`), porque `.onHover` com redimensionamento é instável.
