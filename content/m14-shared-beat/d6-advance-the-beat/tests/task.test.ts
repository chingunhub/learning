import { expect } from 'expect';
import { parseRoom } from '../src/room.js';
import { makeWorld, stepWorld } from '../src/world.js';
const room = parseRoom(['#a..@A.E#']);
test(
  'all actors spawn together on fresh worlds with private crates',
  () => {
    const r = parseRoom(['@$..E']);
    const w = makeWorld(r, 2);
    expect(w).toEqual({ actors: [0, 0, 0], crates: [1], tick: 0, won: false });
    const next = makeWorld(r);
    expect(w.crates).not.toBe(r.crates);
    expect(next.crates).not.toBe(w.crates);
    expect(next.actors).not.toBe(w.actors);
    expect(next).toEqual({ actors: [0], crates: [1], tick: 0, won: false });
  },
  { hint: 'Allocate one slot per echo plus the live actor, and copy the crate array.' },
);
test(
  'arriving on a plate opens its door for the following beat',
  () => {
    const w = { actors: [2, 4], crates: [], tick: 0, won: false };
    const one = stepWorld(room, w, ['L', 'R']);
    expect(one).toEqual({ actors: [1, 4], crates: [], tick: 1, won: false });
    expect(stepWorld(room, one, ['.', 'R']).actors).toEqual([1, 5]);
    expect(w.actors).toEqual([2, 4]);
  },
  { hint: 'Compute openChannels once on the starting world. Hand the same result to all actors.' },
);
test(
  'a door stays open for a beat on which its holder walks away',
  () => {
    const prev = { actors: [1, 4], crates: [], tick: 5, won: false };
    expect(stepWorld(room, prev, ['R', 'R'])).toEqual({ actors: [2, 5], crates: [], tick: 6, won: false });
  },
  { hint: 'Both plans see the plate occupied at the start, regardless of actor order.' },
);
test(
  'a waiting actor and a blocked actor still spend a beat',
  () => {
    const w = makeWorld(room, 1);
    expect(stepWorld(room, w, ['R'])).toEqual({ ...w, tick: 1 });
  },
  { hint: 'Missing inputs wait. The clock advances once for the entire command list.' },
);
test(
  'only the last actor can win and winning freezes later inputs',
  () => {
    const r = parseRoom(['@.E']);
    const before = { actors: [1, 0], crates: [], tick: 0, won: false };
    const echo = stepWorld(r, before, ['R', 'R']);
    expect(echo.won).toBe(false);
    const won = stepWorld(r, echo, ['.', 'R']);
    expect(won).toEqual({ actors: [2, 2], crates: [], tick: 2, won: true });
    expect(stepWorld(r, won, ['L', 'L'])).toEqual(won);
  },
  { hint: 'The newest, live actor is last. Stop clock and motion once that actor reaches E.' },
);
test(
  'world ticks commit simultaneous crate claims through the same resolver',
  () => {
    const r = parseRoom(['@...E', '.....', '.....']);
    const w = { actors: [5, 1], crates: [6], tick: 0, won: false };
    expect(stepWorld(r, w, ['R', 'D'])).toEqual({ ...w, tick: 1 });
  },
  { hint: 'Gather every proposal before resolving any of them.' },
);
