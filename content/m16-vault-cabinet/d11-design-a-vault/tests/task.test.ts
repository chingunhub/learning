import { expect } from 'expect';
import { soloDistance } from '../src/design.js';
import { inspectPuzzle } from '../src/inspection.js';
import { parseRoom } from '../src/room.js';
import { workshop, witness } from '../src/workshop.js';
import { VAULTS } from '../src/vaults.js';
import { makeWorld, stepWorld } from '../src/world.js';
test(
  'find the shortest solo escape and respect the inclusive budget',
  () => {
    const r = parseRoom(['@..E', '....']);
    expect(soloDistance(r, 3)).toBe(3);
    expect(soloDistance(r, 2)).toBeNull();
    expect(soloDistance(r, 0)).toBeNull();
  },
  { hint: 'A FIFO queue finds the shortest path. Check victory before refusing to expand at the limit.' },
);
test(
  'walls can force a longer route than the geometric distance',
  () => {
    const room = parseRoom(['@#E', '...']);
    expect(soloDistance(room, 8)).toBe(4);
  },
  { hint: 'Expand actual stepWorld transitions and count their beats.' },
);
test(
  'a runner must sometimes revisit a square after moving a crate',
  () => {
    const room = parseRoom(['@$.a#', '.###.', '..A.E']);
    expect(soloDistance(room, 10)).toBe(10);
  },
  {
    hint: 'A visited key needs both the runner cell and the crate configuration. The door can change on a later visit.',
  },
);
test(
  'remote doors can be unreachable within the whole solo budget',
  () => {
    expect(soloDistance(parseRoom(VAULTS[1].rows), 12)).toBeNull();
    expect(soloDistance(parseRoom(['@#E']), 12)).toBeNull();
  },
  { hint: 'Return null when the queue runs out. Waiting with a single actor cannot change this room.' },
);
test(
  'your own workshop has a winning echo recording and no solo escape within its budget',
  () => {
    const report = inspectPuzzle(workshop, witness);
    if (!report.ok) throw new Error(report.reason);
    expect(report.ok).toBe(true);
  },
  {
    hint: 'Run the inspection in the preview. Repair any solo shortcut, then supply the actual button tapes that win.',
  },
);

test(
  'an independent runner cannot take a shortcut through your workshop',
  () => {
    const room = parseRoom(workshop?.rows);
    if (
      !room ||
      room.width > 12 ||
      room.height > 8 ||
      room.crates.length > 1 ||
      !Number.isInteger(workshop.limit) ||
      workshop.limit < 1 ||
      workshop.limit > 12
    ) {
      throw new Error('Finish the workshop blueprint and its beat budget first.');
    }
    const start = makeWorld(room);
    const queue = [{ world: start, route: '' }];
    const key = (world) => [world.actors[0], ...world.crates].join(',');
    const seen = new Set([key(start)]);
    for (let head = 0; head < queue.length; head++) {
      const { world, route } = queue[head];
      if (route.length >= workshop.limit) continue;
      for (const input of ['U', 'R', 'D', 'L']) {
        const next = stepWorld(room, world, [input]);
        const path = route + input;
        if (next.won)
          throw new Error('A solo runner escaped with ' + path + '. Trace that shortcut in your room.');
        const id = key(next);
        if (!seen.has(id)) {
          seen.add(id);
          queue.push({ world: next, route: path });
        }
      }
    }
  },
  {
    hint: 'Follow the solo route in the feedback. The workshop needs both a convincing echo escape and a layout that actually requires it.',
  },
);
