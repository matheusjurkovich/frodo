# System controls are the native ones, borrowed

[Português](0004-borrowed-native-controls.pt-BR.md)

Wi-Fi, Bluetooth, the volume and brightness sliders and the calendar on the island are GNOME Shell's own actors, taken from Quick Settings or from the date menu by `ActorLoan` and returned in their original order on close. Reimplementing each control would mean redoing the logic of NetworkManager, BlueZ and the like and chasing every shell version; borrowed, the behavior is the system's.

The exception is the Mixer, which talks directly to `Gvc` because the shell has no volume control per app.

## Consequences

The user's theme restyles the native widget, so every borrowed widget needs every visual property set in Frodo's CSS. Touching these actors depends on the shell's private API (ADR-0003).

When the Frodo language differs from the language of the computer, the fixed text of the control is swapped for the one in the catalog while it is borrowed and goes back to the original on return (`shared/ui/native-labels.ts`). The list of known phrases follows the shell version.
