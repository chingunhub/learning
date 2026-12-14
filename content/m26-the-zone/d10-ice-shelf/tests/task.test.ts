import { expect } from 'expect';
import * as subject from '../src/bank.js';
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

import { field, act } from '../src/field.js';
import { stageZone } from '../src/zoneStarts.js';
import { emptyZone, activate } from '../src/charge.js';
const saved = (n) => Array.from({ length: n }, () => Array(10).fill('#777777'));
function line(row) {
  return Array.from({ length: 10 }, (_, col) => ({ row, col, color: row + '-' + col }));
}

test(
  'Rebuild scrambled cells above old ice without losing a colour',
  () => {
    const g = field(4);
    g.grid[19][7] = '#abc';
    const z = Object.freeze({
      ...activate(emptyZone(12), 100),
      bank: saved(6),
      power: 5,
      bonus: 50,
    });
    const cells = Object.freeze([...line(12), ...line(9)].reverse());
    const next = subject.freeze(z, g, shot(2, { cells, points: 400 }));
    expect(next.bank).toHaveLength(8);
    expect(next.bank.slice(0, 2)).toEqual([9, 12].map((y) => line(y).map((c) => c.color)));
    expect(z.bank).toHaveLength(6);
    expect(g.grid).toHaveLength(18);
    expect(g.grid[17][7]).toBe('#abc');
    expect(next).toMatchObject({ power: 6, bonus: 650 });
    expect(g.score).toBe(600);
  },
  {
    hint: 'Sort numeric keys. Include the action which reaches eight. The base score was paid before freeze.',
  },
);

test(
  'The first six lines use headroom and a full start increases the score',
  () => {
    const g = field(7);
    const z = activate(emptyZone(24), 0);
    const n = subject.freeze(z, g, shot(1, { cells: line(9), points: 150 }));
    expect(n.bonus).toBe(250);
    expect(g.grid).toHaveLength(20);
    expect(subject.freeze(n, g, null)).toEqual(n);
    expect(subject.freeze(n, g, shot(0))).toEqual(n);
    expect(subject.freeze(emptyZone(), g, shot(1, { cells: line(1) }))).toEqual(emptyZone());
    expect(g.score).toBe(250);
  },
  {
    hint: 'Use charge at activation, stored in quarters. Ignore missing, quiet and inactive actions.',
  },
);

test(
  'The 26th row leaves no live cells and a fresh spawn can recover',
  () => {
    const seat = { game: field(4) };
    stageZone(seat, 'Reach 26');
    const note = act(seat.game, ' ');
    expect(note.perfect).toBe(true);
    const z = subject.freeze(seat.zone, seat.game, note);
    expect(z.bank).toHaveLength(26);
    expect(z.bonus).toBe(200 + 2 * note.points);
    expect(seat.game.grid).toHaveLength(0);
    expect(seat.game.over).toBe(true);
    subject.thaw(seat.game, true);
    expect(seat.game.grid).toEqual(createGrid());
    expect(seat.game.over).toBe(false);
    expect(seat.game.piece.row).toBe(0);
  },
  {
    hint: "At zero height don't keep the entire array by mistake. Recheck the spawn after restoring room.",
  },
);

test(
  'Manual release preserves the distance to the floor',
  () => {
    const g = field(10);
    g.grid = g.grid.slice(-9);
    g.grid[8][2] = '#eee';
    g.piece = { ...createPiece('L'), row: 3 };
    subject.thaw(g);
    expect(g.grid).toHaveLength(20);
    expect(g.piece.row).toBe(14);
    expect(g.grid[19][2]).toBe('#eee');
    g.grid[0][1] = '#222';
    expect(g.grid[1][1]).toBeNull();
  },
  { hint: 'Restore independent rows and shift a moving piece with the settled cells.' },
);
