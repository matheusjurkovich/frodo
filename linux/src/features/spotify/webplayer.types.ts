export type WebPlayerEvent =
    | {readonly kind: 'ready'}
    | {readonly kind: 'not-ready'}
    | {readonly kind: 'state'; readonly playing: boolean}
    | {readonly kind: 'error'; readonly reason: string; readonly message: string};
