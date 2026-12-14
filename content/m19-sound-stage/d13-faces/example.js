import { react } from './src/mood.js';

// Two faces see the same event. Does the mood last?
const cue = { perfect: true };
for (const age of [0, 1200, 1600]) {
  console.log(age, react('perfect', cue, age), react('speed', cue, age));
}
