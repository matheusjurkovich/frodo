export const shellMotion = {enable_animations: true, slow_down_factor: 1};

export default {
    Settings: {get: (): typeof shellMotion => shellMotion},
};
