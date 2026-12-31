import {WatchedDirectory} from './watched-directory-service.js';
import {removeDirs, settle, tmpDir, waitUntil, writeFile} from '../../../tests/fixtures.js';

describe('WatchedDirectory', () => {
    const dirs: string[] = [];

    afterEach(() => {
        removeDirs(dirs);
    });

    it('avisa quando a leitura de um arquivo novo muda algo', async () => {
        const root = tmpDir(dirs);
        const onChanged = jasmine.createSpy('onChanged');
        const watched = new WatchedDirectory(root, {read: () => Promise.resolve(true), forget: () => false, onChanged});
        await watched.ready;
        writeFile(`${root}/a.json`, '{}');
        await waitUntil(() => onChanged.calls.any());
        expect(onChanged).toHaveBeenCalled();
        watched.destroy();
    });

    it('destruído no meio de uma leitura, não avisa quando ela termina', async () => {
        const root = tmpDir(dirs);
        const onChanged = jasmine.createSpy('onChanged');
        let finish: ((changed: boolean) => void) | null = null;
        const watched = new WatchedDirectory(root, {
            read: () =>
                new Promise(resolve => {
                    finish = resolve;
                }),
            forget: () => false,
            onChanged,
        });
        await watched.ready;
        writeFile(`${root}/a.json`, '{}');
        await waitUntil(() => finish !== null);
        watched.destroy();
        (finish as ((changed: boolean) => void) | null)?.(true);
        await settle(20);
        expect(onChanged).not.toHaveBeenCalled();
    });
});
