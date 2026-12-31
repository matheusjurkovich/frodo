export function sceneAt(scrolled, room, count) {
    if (room <= 0) return 0;
    return Math.min(count - 1, Math.max(0, Math.floor((scrolled / room) * count)));
}

export function scrollFor(scene, room, count) {
    return ((scene + 0.5) / count) * room;
}
