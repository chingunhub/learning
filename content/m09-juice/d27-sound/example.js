import { soundsFor } from './src/sound.js';

// One landing can earn several cues. Which do you hear?
const event = { rows: 4, spin: 'none', perfect: true, broke: 0 };
console.log(soundsFor(event));
event.perfect = false;
event.broke = 5;
console.log(soundsFor(event));
