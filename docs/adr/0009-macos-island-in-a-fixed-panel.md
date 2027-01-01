# On macOS, the island is a fixed-size panel with the shape animated inside

[Português](0009-macos-island-in-a-fixed-panel.pt-BR.md)

The `NSPanel` has the maximum size of the island plus the margin for the bounce and never changes its frame; the shape is animated by SwiftUI, and `hitTest` lets clicks outside it pass through. The rule came out of the macOS spikes (recorded in `macos/CLAUDE.md`, "Panel and hover"); the exact reason for discarding the frame animation was not written down.

## Consequences

- Native AppKit controls (`Toggle`, `Slider`, `Stepper`) do not receive clicks in this panel, which is why the gesture-based `FrodoSwitch`, `FrodoSlider`, `FrodoStepper` and `FrodoCheckbox` exist.
- Hover uses `NSTrackingArea` to open and a timer check to close (`HoverIntent`), because `.onHover` with resizing is unstable.
