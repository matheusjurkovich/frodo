import type Gio from 'gi://Gio';
import {shellSettings} from '../../../tests/fixtures.js';
import {shellMotion} from '../../../tests/shell/St.js';
import {A11Y_INTERFACE_SCHEMA, REDUCED_MOTION_KEY} from '../desktop-interface.const.js';
import {motionScale, paced, setMotionSettings} from './motion-scale.js';

describe('motion scale', () => {
    const fade = {opacity: 0, duration: 200, delay: 50};
    let accessibility: Gio.Settings;

    beforeEach(() => {
        accessibility = shellSettings(A11Y_INTERFACE_SCHEMA);
        setMotionSettings(accessibility);
    });

    afterEach(() => {
        setMotionSettings(null);
        Object.assign(shellMotion, {enable_animations: true, slow_down_factor: 1});
    });

    it('follows the shell when gnome does not ask for reduced motion', () => {
        shellMotion.slow_down_factor = 3;
        expect(motionScale()).toBe(3);
        expect(paced(fade)).toEqual(fade);
        shellMotion.enable_animations = false;
        expect(motionScale()).toBe(0);
    });

    it('drops springs to zero while reduced motion is on and restores them when it goes off', () => {
        accessibility.set_string(REDUCED_MOTION_KEY, 'reduce');
        expect(motionScale()).toBe(0);
        accessibility.set_string(REDUCED_MOTION_KEY, 'no-preference');
        expect(motionScale()).toBe(1);
    });

    it('takes duration and delay out of an ease while reduced motion is on', () => {
        accessibility.set_string(REDUCED_MOTION_KEY, 'reduce');
        expect(paced(fade)).toEqual({opacity: 0, duration: 0, delay: 0});
        accessibility.set_string(REDUCED_MOTION_KEY, 'no-preference');
        expect(paced(fade)).toEqual(fade);
    });

    it('stops reading the preference after the extension is turned off', () => {
        accessibility.set_string(REDUCED_MOTION_KEY, 'reduce');
        expect(motionScale()).toBe(0);
        setMotionSettings(null);
        expect(motionScale()).toBe(1);
    });
});
