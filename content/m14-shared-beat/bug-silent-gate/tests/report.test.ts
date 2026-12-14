import { parseRoom } from '../src/room.js';
import { openChannels } from '../src/signals.js';
import { expect } from 'expect';

test(
  'Report · A door that only trusts feet',
  () => {
    const room = parseRoom(['@aaAE']);
    const two = openChannels(room, { actors: [1, 2], crates: [] });
    const mixed = openChannels(room, { actors: [1], crates: [2] });
    expect([two, mixed]).toEqual([['a'], ['a']]);
  },
  { hint: 'Ask which cells the actors and boxes occupy together.' },
);
