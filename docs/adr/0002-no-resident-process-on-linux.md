# On Linux, everything runs inside gnome-shell

[Português](0002-no-resident-process-on-linux.pt-BR.md)

The extension creates no resident process and uses no npm dependency at runtime: disk reads, D-Bus and network happen inside `gnome-shell`, and it polls only while the part of the UI that needs the data is visible. A short-lived process starts only from a user action (`git`, `gh`, `tar`) or from the assistants' hook. The product was born as a lightweight alternative to an app that cost hundreds of MB, so RAM and extra processes are the cost it exists to avoid.

The only exception is Spotify Soloist (ADR-0008), a child of the extension, which starts only when the user plays something and stops when idle, on disconnect and in `disable()`.

## Consequences

An unhandled error brings down the whole shell, not a separate process: a network or read failure becomes a notice, never an exception that propagates, and every signal, timer and patch made in `enable()` has to be undone in `disable()`.
