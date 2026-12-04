import type Gio from 'gi://Gio';

export function settle<T>(
    start: (callback: (source: null, result: Gio.AsyncResult) => void) => void,
    finish: (result: Gio.AsyncResult) => T,
): Promise<T> {
    return new Promise((resolve, reject) => {
        start((_source, result) => {
            try {
                resolve(finish(result));
            } catch (error) {
                reject(error instanceof Error ? error : new Error(String(error)));
            }
        });
    });
}
