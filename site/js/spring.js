const MAX_SECONDS = 0.05;
const STEP_SECONDS = 0.006;
const STILL_SPEED = 0.4;
const STILL_DISTANCE = 0.2;

export const PILL_SPRING = {stiffness: 190, damping: 19};
export const CALM_SPRING = {stiffness: 130, damping: 23};

export function advance(body, speed, aim, {stiffness, damping}, seconds) {
    const total = Math.min(MAX_SECONDS, seconds);
    const steps = Math.ceil(total / STEP_SECONDS);
    const step = total / steps;
    let moving = false;
    for (const key of Object.keys(body)) {
        for (let i = 0; i < steps; i++) {
            speed[key] += ((aim[key] - body[key]) * stiffness - speed[key] * damping) * step;
            body[key] += speed[key] * step;
        }
        if (Math.abs(speed[key]) > STILL_SPEED || Math.abs(aim[key] - body[key]) > STILL_DISTANCE) moving = true;
    }
    if (!moving) {
        for (const key of Object.keys(body)) {
            body[key] = aim[key];
            speed[key] = 0;
        }
    }
    return moving;
}
