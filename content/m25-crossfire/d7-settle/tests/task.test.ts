import { expect } from 'expect';
import * as subject from '../src/settle.js';
import { seededGame } from '../cpu/turn.js';
import { createPiece } from '../engine/pieces.js';
import { createGrid } from '../engine/grid.js';
import { boardFrom } from '../cpu/scenarios.js';
import { GARBAGE } from '../rivals/counter.js';
const shot = (rows = 0, extra = {}) => ({
  rows,
  spin: 'none',
  type: 'I',
  chain: 0,
  combo: rows ? 1 : 0,
  perfect: false,
  broke: 0,
  lost: 0,
  points: 0,
  cells: [],
  ...extra,
});

import { createRandom } from '../engine/random.js';
import { waiting } from '../src/packets.js';

test(
  'Separate generators and queues for equally seeded seats',
  () => {
    const a = subject.player('A', 64),
      b = subject.player('B', 64);
    expect(a).toMatchObject({
      id: 'A',
      pending: [],
      gap: null,
      stats: { generated: 0, cancelled: 0, sent: 0, taken: 0 },
    });
    expect(a.random()).toBe(createRandom(64 + 709)());
    expect(a.game.queue).toEqual(b.game.queue);
    expect(a.game.random).not.toBe(b.game.random);
    expect(a.stats).not.toBe(b.stats);
    expect(a.pending).not.toBe(b.pending);
  },
  { hint: 'The game and the packet maker own different sources of randomness.' },
);

test(
  'Packets keep their senders, own one gap each and arrive together',
  () => {
    const s = subject.player('A', 3),
      other = subject.player('B', 3);
    s.random = () => 0;
    subject.receive(s, 'Bo', 12, 250);
    subject.receive(s, 'Cy', 1, 900);
    subject.receive(s, 'Cy', 0, 900);
    expect(s.pending).toEqual([
      { from: 'Bo', lines: 5, gap: 0, at: 1000 },
      { from: 'Bo', lines: 5, gap: 1, at: 1000 },
      { from: 'Bo', lines: 2, gap: 0, at: 1000 },
      { from: 'Cy', lines: 1, gap: 1, at: 1650 },
    ]);
    expect(s.gap).toBe(1);
    expect(s.game.random()).toBe(other.game.random());
  },
  {
    hint: "Group by fives before rolling. Skip the previous packet's gap even when the sender changes.",
  },
);

test(
  'A clear stalls, a quiet lock raises at most six, a counterattack cancels first',
  () => {
    const s = subject.player('A', 2);
    subject.receive(s, 'B', 12, 0);
    expect(subject.settle(s, shot(1), 750)).toEqual({ outgoing: 0, cancelled: 0, rise: 0 });
    expect(subject.settle(s, shot(), 800)).toEqual({ outgoing: 0, cancelled: 0, rise: 6 });
    expect(waiting(s.pending)).toBe(6);
    expect(s.game.grid.filter((r) => r.includes(GARBAGE))).toHaveLength(6);
    expect(subject.settle(s, shot(2, { perfect: true }), 900)).toEqual({
      outgoing: 4,
      cancelled: 6,
      rise: 0,
    });
    expect(s.stats).toEqual({ generated: 10, cancelled: 6, sent: 0, taken: 6 });
  },
  {
    hint: 'A successful clear can stall even with zero power. Count the rows installed on a quiet lock.',
  },
);

test(
  'Shelter, missing locks and overflow have different rules',
  () => {
    const s = subject.player('A', 9);
    subject.receive(s, 'B', 4, 0);
    expect(subject.settle(s, shot(), 749).rise).toBe(0);
    expect(subject.settle(s, shot(), 750, 0, true).rise).toBe(0);
    expect(subject.settle(s, null, 800, 2)).toEqual({ outgoing: 0, cancelled: 2, rise: 0 });
    s.game.grid[0][0] = '#fff';
    expect(subject.settle(s, shot(), 820).rise).toBe(2);
    expect(s.game.over).toBe(true);
  },
  { hint: 'No lock is different from a quiet lock. Pass overflow along to install.' },
);
