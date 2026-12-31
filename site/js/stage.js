import {asset, createIsland, renderPlayer} from './island.js';
import {createPlayer} from './player.js';
import {sceneAt, scrollFor} from './scenes.js';
import {advance, CALM_SPRING, PILL_SPRING} from './spring.js';

const COLORS = {
    orange: ['#c7431a', '#ffffff'],
    blue: ['#3584e4', '#0a0a0b'],
    teal: ['#2190a4', '#0a0a0b'],
    green: ['#3a944a', '#0a0a0b'],
    yellow: ['#c88800', '#0a0a0b'],
    red: ['#e62d42', '#0a0a0b'],
    pink: ['#d56199', '#0a0a0b'],
    purple: ['#9141ac', '#ffffff'],
    slate: ['#6f8396', '#0a0a0b'],
};
const COVERS = ['img/capa-1.svg', 'img/capa-2.svg', 'img/capa-3.svg'];
const LENGTHS = [214, 187, 241];
const CAP_HEIGHT = 0.7;
const ISLAND_ROWS = 47.4;
const ISLAND_RADIUS = 2.8;
const MIN_ISLAND_UNIT = 8;
const SMOOTH_SCENES = 2;
const PAGE_KEYS = {PageDown: 1, PageUp: -1};
const LAYER_OUT_MS = 140;
const COPIED_MS = 1800;

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const page = document.documentElement;
const texts = JSON.parse($('#texts').textContent);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const track = $('#track');
const stage = $('#stage');
const island = createIsland($('#island'));
const install = $('#instalar');
const languages = $('.languages');
const player = createPlayer(
    texts.tracks.map(([title, artist], index) => ({title, artist, length: LENGTHS[index], cover: asset(COVERS[index])})),
);
player.at = 163;

function splitWords(heading) {
    let order = 0;
    for (const holder of [heading, ...$$('.soft', heading)]) {
        for (const node of [...holder.childNodes]) {
            if (node.nodeType !== Node.TEXT_NODE) continue;
            const pieces = node.textContent.split(/([ \n]+)/).map(piece => {
                if (piece.trim() === '') return piece && ' ';
                const word = document.createElement('span');
                word.className = 'word';
                word.style.setProperty('--order', order++);
                word.textContent = piece;
                return word;
            });
            node.replaceWith(...pieces);
        }
    }
}

const scenes = $$('.say').map(section => {
    const {pill: name, page: tab, ground, answer} = section.dataset;
    const slot = $('.slot', section);
    const pill = slot && $('.pill', slot);
    if (pill) {
        const label = document.createElement('span');
        label.className = 'sr';
        label.textContent = pill.dataset.label;
        slot.replaceChildren(label);
    }
    splitWords($('h1, h2', section));
    return {section, name: name ?? tab, tab, ground, answer, slot, pill, moment: section.dataset.name};
});
scenes.push({section: null, name: 'install', ground: install.dataset.ground});
const story = scenes.filter(scene => !scene.answer);
const joining = $('#joining').content.firstElementChild;
const pills = Object.fromEntries(scenes.filter(scene => scene.pill).map(scene => [scene.name, scene.pill]));
pills.joining = joining;

const shape = document.createElement('div');
shape.id = 'shape';
shape.tabIndex = -1;
shape.innerHTML = '<div id="clip"></div>';
stage.append(shape);
const clip = $('#clip');

$('#moments').append(
    ...story
        .filter(scene => scene.moment)
        .map(scene => {
            const button = document.createElement('button');
            button.textContent = scene.moment;
            button.dataset.scene = story.indexOf(scene);
            return button;
        }),
);
$('#colors').append(
    ...Object.entries(COLORS).map(([name, [color]]) => {
        const button = document.createElement('button');
        button.title = texts.colors[name];
        button.dataset.color = name;
        button.setAttribute('aria-label', texts.colors[name]);
        button.style.setProperty('--swatch', color);
        return button;
    }),
);

for (const element of [...Object.values(pills), island.root, install]) {
    element.classList.add('layer');
    element.remove();
}

const sizes = {};
let islandTop = 0;

function withHidden(element, read) {
    const held = element.isConnected;
    if (!held) {
        element.style.visibility = 'hidden';
        stage.append(element);
    }
    const value = read();
    if (!held) {
        element.remove();
        element.style.visibility = '';
    }
    return value;
}

function fitSlot(scene, name) {
    const {w, h} = sizes[name];
    const phrase = parseFloat(getComputedStyle(scene.slot.parentElement).fontSize);
    scene.slot.style.width = `${w}px`;
    scene.slot.style.height = `${h}px`;
    scene.slot.style.verticalAlign = `${(phrase * CAP_HEIGHT - h) / 2}px`;
}

function measure() {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    stage.style.setProperty('--stage-width', `${width}px`);
    stage.style.setProperty('--stage-height', `${height}px`);
    for (const [name, pill] of Object.entries(pills)) {
        sizes[name] = withHidden(pill, () => ({w: pill.offsetWidth, h: pill.offsetHeight}));
    }
    for (const scene of scenes) if (scene.slot) fitSlot(scene, scene.name);

    const top = stage.getBoundingClientRect().top;
    const headings = story.filter(scene => scene.tab).map(({section}) => section.lastElementChild.getBoundingClientRect().bottom - top);
    const heading = Math.max(...headings);
    const root = island.root;
    root.style.fontSize = '';
    withHidden(root, () => {
        const fitting = Math.max(MIN_ISLAND_UNIT, (height - heading - 44) / ISLAND_ROWS);
        const unit = Math.min(parseFloat(getComputedStyle(root).fontSize), fitting);
        root.style.fontSize = `${unit}px`;
        const heights = island.heights();
        for (const [tab, natural] of Object.entries(heights)) {
            sizes[tab] = {w: root.offsetWidth, h: Math.min(ISLAND_ROWS * unit, natural), r: ISLAND_RADIUS * unit};
        }
        islandTop = heading + Math.max(20, (height - heading - ISLAND_ROWS * unit) * 0.36);
    });
}

let current = null;
let shown = '';
const body = {x: innerWidth / 2 - 20, y: -60, w: 40, h: 40, r: 20};
const speed = {x: 0, y: 0, w: 0, h: 0, r: 0};
let aim = {...body};
let running = false;
let previous = 0;

function aimFor(scene) {
    const width = stage.clientWidth;
    if (!scene.section) return {x: 0, y: 0, w: width, h: stage.clientHeight, r: 0};
    if (scene.tab) return {x: (width - sizes[scene.tab].w) / 2, y: islandTop, ...sizes[scene.tab]};
    const slot = scene.slot.getBoundingClientRect();
    const frame = stage.getBoundingClientRect();
    const {w, h} = sizes[shown];
    return {x: slot.left - frame.left, y: slot.top - frame.top + (slot.height - h) / 2, w, h, r: h / 2};
}

function paintShape() {
    shape.style.transform = `translate(${body.x}px, ${body.y}px)`;
    shape.style.width = `${Math.max(8, body.w)}px`;
    shape.style.height = `${Math.max(8, body.h)}px`;
    shape.style.borderRadius = `${Math.max(0, Math.min(body.r, body.h / 2))}px`;
}

function frame(now) {
    const seconds = Math.max(0.001, (now - previous) / 1000);
    previous = now;
    running = advance(body, speed, aim, current.pill ? PILL_SPRING : CALM_SPRING, seconds);
    paintShape();
    if (running) requestAnimationFrame(frame);
}

function moveShape() {
    aim = aimFor(current);
    if (reduced.matches) {
        Object.assign(body, aim);
        paintShape();
        return;
    }
    if (running) return;
    running = true;
    previous = performance.now();
    requestAnimationFrame(frame);
}

function swapLayer(name, layer) {
    if (shown === name) return;
    shown = name;
    const focused = clip.contains(document.activeElement);
    for (const old of $$('.layer', clip)) {
        if (old === layer) continue;
        old.classList.remove('in');
        old.classList.add('out');
        old.inert = true;
        setTimeout(() => old.classList.contains('out') && old.remove(), LAYER_OUT_MS);
    }
    layer.classList.remove('out');
    layer.classList.add('in');
    layer.inert = false;
    clip.append(layer);
    shape.dataset.edge = layer.dataset.edge ?? '';
    if (focused) ($('button', layer) ?? shape).focus({preventScroll: true});
}

function floodGround(ground) {
    const olds = $$('.flood', stage);
    if (olds.at(-1)?.dataset.ground === ground) return;
    const flood = document.createElement('div');
    flood.className = 'flood';
    flood.dataset.ground = ground;
    shape.dataset.ground = ground;
    if (olds.length) olds.at(-1).after(flood);
    else stage.prepend(flood);
    const clean = () => olds.forEach(old => old.remove());
    if (reduced.matches || !olds.length) {
        clean();
        return;
    }
    const x = body.x + body.w / 2;
    const y = body.y + body.h / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 20;
    const clipPath = [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`];
    flood.animate({clipPath}, {duration: 1050, easing: 'cubic-bezier(0.65, 0, 0.15, 1)'}).finished.then(clean, clean);
}

function show(scene) {
    if (scene === current) return;
    current = scene;
    for (const {section} of scenes) section?.classList.toggle('on', section === scene.section);
    $('#colors').inert = scene.tab !== 'geral';
    stage.classList.toggle('opened', !scene.pill);
    stage.classList.toggle('last', !scene.section);
    floodGround(scene.ground);
    if (scene.pill) {
        fitSlot(scene, scene.name);
        swapLayer(scene.name, scene.pill);
    } else if (scene.tab) {
        if (shown !== 'island') {
            clip.append(island.root);
            island.reset();
        }
        swapLayer('island', island.root);
        island.show(scene.tab);
    } else swapLayer('install', install);
    const moment = scene.answer ? 0 : story.indexOf(scene);
    $$('#moments button').forEach((button, index) => button.setAttribute('aria-current', index === moment));
    moveShape();
}

let scrolled = -1;
let progress = 0;
let focusInstall = false;
const room = () => track.offsetHeight - stage.offsetHeight;
let span = room();

function followScroll() {
    if (room() !== span) keepPlace();
    const distance = -track.getBoundingClientRect().top;
    progress = distance / span;
    const index = sceneAt(distance, span, story.length);
    if (index === scrolled) return;
    scrolled = index;
    show(story[index]);
    if (focusInstall && current.name === 'install') {
        focusInstall = false;
        install.focus({preventScroll: true});
    }
}

function keepPlace() {
    layout();
    if (room() === span) return;
    span = room();
    scrollTo({top: track.offsetTop + progress * span, behavior: 'instant'});
}

function goTo(index) {
    focusInstall = false;
    if (index === scrolled) {
        show(story[index]);
        return;
    }
    const near = Math.abs(index - scrolled) <= SMOOTH_SCENES;
    scrollTo({top: track.offsetTop + scrollFor(index, room(), story.length), behavior: near && !reduced.matches ? 'smooth' : 'instant'});
}

function goToInstall() {
    goTo(story.length - 1);
    if (current.name === 'install') install.focus({preventScroll: true});
    else focusInstall = true;
}

function layout() {
    measure();
    if (!current) return;
    if (current.pill && shown !== current.name) fitSlot(current, shown);
    moveShape();
}

function paint(name) {
    const [color, text] = COLORS[name];
    page.style.setProperty('--accent', color);
    page.style.setProperty('--on-accent', text);
    for (const button of $$('#colors button')) button.setAttribute('aria-pressed', button.dataset.color === name);
}

const drawPlayer = () => renderPlayer(player, [island.root, pills.music], texts);

async function copy(button) {
    const source = button.previousElementSibling;
    const label = $('b', button) ?? button;
    try {
        await navigator.clipboard.writeText(source.textContent.trim());
        label.textContent = texts.copied;
    } catch {
        getSelection().selectAllChildren(source);
        label.textContent = texts.selected;
    }
    setTimeout(() => (label.textContent = texts.copy), COPIED_MS);
}

function remember(language) {
    try {
        localStorage.setItem('frodo-language', language);
    } catch {}
}

const answer = name => show(scenes.find(scene => scene.answer === name));
const ACTIONS = {
    allow: () => answer('allow'),
    deny: () => answer('deny'),
    join: () => {
        swapLayer('joining', joining);
        fitSlot(current, 'joining');
        moveShape();
    },
    toggle: () => {
        player.toggle();
        drawPlayer();
    },
    skip: button => {
        player.skip(Number(button.dataset.step));
        drawPlayer();
    },
    copy,
};

drawPlayer();
paint('orange');
measure();
followScroll();
if (location.hash === '#instalar') {
    const arrive = () => requestAnimationFrame(goToInstall);
    if (document.readyState === 'complete') arrive();
    else addEventListener('load', arrive, {once: true});
}
document.fonts.ready.then(layout);

document.addEventListener('click', event => {
    if (!languages.contains(event.target)) languages.open = false;
    const target = event.target.closest('button, a');
    if (!target) return;
    const {act, pageLink, scene, color, language} = target.dataset;
    if (language) remember(language);
    if (target.getAttribute('href') === '#instalar') {
        event.preventDefault();
        goToInstall();
    } else if (act) ACTIONS[act](target);
    else if (pageLink) goTo(story.findIndex(({tab}) => tab === pageLink));
    else if (scene) goTo(Number(scene));
    else if (color) paint(color);
});
addEventListener('scroll', followScroll, {passive: true});
addEventListener('resize', () => {
    keepPlace();
    followScroll();
});
addEventListener('keydown', event => {
    if (event.key === 'Escape' && languages.open) {
        languages.open = false;
        $('summary', languages).focus();
    }
    const space = event.key === ' ' && !event.target.closest('button, a, summary') && (event.shiftKey ? -1 : 1);
    const step = space || PAGE_KEYS[event.key];
    const next = scrolled + step;
    if (!step || !story[next] || event.ctrlKey || event.altKey || event.metaKey) return;
    event.preventDefault();
    goTo(next);
});
setInterval(() => {
    if (document.hidden) return;
    player.tick();
    drawPlayer();
}, 1000);
