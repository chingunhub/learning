import { expect } from 'expect';
import { parseRoom } from '../src/room.js';
import { propose } from '../src/intent.js';
const room = parseRoom(['@...E', '....#', '..A..']);
test(
  'a free walk proposes a new actor cell',
  () => {
    expect(propose(room, { actors: [0], crates: [] }, 0, 'R')).toEqual({ from: 0, to: 1, push: null });
  },
  { hint: 'A legal neighbor without a box is an ordinary walk.' },
);
test(
  'a push describes both parts without changing the starting state',
  () => {
    const state = Object.freeze({ actors: Object.freeze([0]), crates: Object.freeze([1, 8]) });
    expect(propose(room, state, 0, 'R')).toEqual({ from: 0, to: 1, push: { from: 1, to: 2 } });
    expect(state.crates).toEqual([1, 8]);
    const twoActors = { actors: [1, 2], crates: [7] };
    expect(propose(room, twoActors, 1, 'D', ['a'])).toEqual({ from: 2, to: 7, push: { from: 7, to: 12 } });
  },
  {
    hint: 'Start at the requested actor index. The actor takes the old crate cell and the crate advances one cell in the same direction.',
  },
);
test(
  'a wall, an edge, or a second crate stops the whole push',
  () => {
    for (const [actor, crates] of [
      [7, [8]],
      [3, [4]],
      [0, [1, 2]],
    ]) {
      expect(propose(room, { actors: [actor], crates }, 0, 'R')).toEqual({
        from: actor,
        to: actor,
        push: null,
      });
    }
  },
  { hint: 'A valid first step can still lead to a blocked second step. Reject both parts together.' },
);
test(
  'actors may share a walking cell but crates may not enter an occupied cell',
  () => {
    expect(propose(room, { actors: [0, 1], crates: [] }, 0, 'R').to).toBe(1);
    expect(propose(room, { actors: [0, 2], crates: [1] }, 0, 'R')).toEqual({ from: 0, to: 0, push: null });
  },
  { hint: 'Consult all starting actor positions only when checking the crate destination.' },
);
test(
  'opening a door changes whether a crate can be pushed through it',
  () => {
    const state = { actors: [10], crates: [11] };
    expect(propose(room, state, 0, 'R').push).toBeNull();
    expect(propose(room, state, 0, 'R', ['a']).push).toEqual({ from: 11, to: 12 });
  },
  { hint: 'Pass the same open-channel snapshot to both destination checks.' },
);
