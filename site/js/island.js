import {clock} from './player.js';

const HEAD_AND_PADDING = 6.4;

export const asset = path => new URL(`../${path}`, import.meta.url).href;

export function createIsland(root) {
    const pages = [...root.querySelectorAll('.page')];
    const tabs = [...root.querySelectorAll('.tabs button')];
    return {
        root,
        reset() {
            for (const page of pages) page.classList.remove('on');
            root.getBoundingClientRect();
        },
        show(name) {
            const current = pages.findIndex(page => page.dataset.pageBody === name);
            pages.forEach((page, index) => {
                page.style.setProperty('--side', Math.sign(index - current));
                page.classList.toggle('on', index === current);
                page.inert = index !== current;
            });
            for (const tab of tabs) {
                tab.classList.toggle('on', tab.dataset.pageLink === name);
                tab.setAttribute('aria-current', tab.dataset.pageLink === name);
            }
        },
        heights() {
            const unit = parseFloat(getComputedStyle(root).fontSize);
            return Object.fromEntries(pages.map(page => [page.dataset.pageBody, page.offsetHeight + HEAD_AND_PADDING * unit]));
        },
    };
}

export function renderPlayer(player, roots, {pause, play}) {
    const {title, artist, length, cover} = player.track;
    const each = (part, apply) => {
        for (const root of roots) for (const element of root.querySelectorAll(`[data-player=${part}]`)) apply(element);
    };
    each('title', element => (element.textContent = title));
    each('artist', element => (element.textContent = artist));
    each('at', element => (element.textContent = clock(player.at)));
    each('total', element => (element.textContent = clock(length)));
    each('fill', element => (element.style.width = `${(player.at / length) * 100}%`));
    each('cover', element => {
        const image = element.firstElementChild;
        if (image.src === cover) return;
        const next = image.cloneNode();
        next.src = cover;
        next.classList.add('new');
        image.replaceWith(next);
    });
    each('toggle', element => {
        element.setAttribute('aria-label', player.playing ? pause : play);
        element.querySelector('use').setAttribute('href', asset(player.playing ? 'icons.svg#pause' : 'icons.svg#play'));
    });
    document.documentElement.classList.toggle('paused', !player.playing);
}
