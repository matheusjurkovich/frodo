import type Gio from 'gi://Gio';

export function logUnlessCancelled(error: unknown, cancellable: Gio.Cancellable, context?: string): void {
    if (!cancellable.is_cancelled()) logError(error as object, context);
}
