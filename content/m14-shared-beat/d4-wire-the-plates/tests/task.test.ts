import { expect } from 'expect';
import { parseRoom } from '../src/room.js';
import { openChannels } from '../src/signals.js';
const room = parseRoom(['@aaA', 'bbBE']);
test(
  'one actor powers a matching single plate',
  () => {
    expect(openChannels(parseRoom(['@aAE']), { actors: [1], crates: [] })).toEqual(['a']);
  },
  { hint: 'Look at the terrain under the actor. A lowercase letter names its channel.' },
);
test(
  'all plates of one channel must be occupied at the same time',
  () => {
    expect(openChannels(room, { actors: [1, 1], crates: [] })).toEqual([]);
    expect(openChannels(room, { actors: [1], crates: [2] })).toEqual(['a']);
  },
  { hint: 'Two actors on one plate cannot cover a second plate. Check each plate cell.' },
);
test(
  'crates and echoes can power independent channels in stable order',
  () => {
    expect(openChannels(room, { actors: [5, 2], crates: [4, 1] })).toEqual(['a', 'b']);
    expect(openChannels(room, { actors: [4, 5], crates: [1] })).toEqual(['b']);
  },
  { hint: 'Combine actor and crate cells as weights, then evaluate a and b independently.' },
);
test(
  'a channel without plates stays off, even when someone stands on its door',
  () => {
    expect(openChannels(parseRoom(['@ABE']), { actors: [1, 2], crates: [] })).toEqual([]);
  },
  { hint: 'An empty list passes every(). Require at least one real plate on the channel.' },
);
test(
  'a signal query leaves the weights where they were',
  () => {
    const state = Object.freeze({ actors: Object.freeze([4, 5]), crates: Object.freeze([1, 2]) });
    expect(openChannels(room, state)).toEqual(['a', 'b']);
    expect(state.actors).toEqual([4, 5]);
  },
  { hint: 'Collect positions into your own set. A signal reading only observes the room.' },
);
