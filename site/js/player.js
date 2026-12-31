export function clock(seconds) {
    return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}

export function createPlayer(tracks) {
    let index = 0;
    return {
        at: 0,
        playing: true,
        get track() {
            return tracks[index];
        },
        toggle() {
            this.playing = !this.playing;
        },
        skip(step) {
            index = (index + step + tracks.length) % tracks.length;
            this.at = 0;
            this.playing = true;
        },
        tick() {
            if (!this.playing) return;
            this.at += 1;
            if (this.at >= this.track.length) this.skip(1);
        },
    };
}
