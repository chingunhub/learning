import { expect } from 'expect';
import * as subject from '../src/memo.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}

test(
  'Column zero is the least significant bit',
  () => {
    const row = boardFrom(['#..#.....#'])[19];
    expect(subject.rowMask(row)).toBe(521);
    expect(subject.rowMask(row.map(() => null))).toBe(0);
    expect(subject.rowMask(row.map(() => 0))).toBe(1023);
  },
  { hint: 'Test against null. A cell colour can be any other value.' },
);

test(
  'Equivalent boards ignore paint and score',
  () => {
    const a = view(mini, 'S', 'TL', 'I', true);
    const b = view(mini, 'S', 'TL', 'I', true);
    b.grid[19][0] = 'blue';
    b.score = 123;
    const key = subject.stateKey(a, 2);
    expect(typeof key).toBe('string');
    expect(subject.stateKey(b, 2)).toBe(key);
  },
  {
    hint: 'Use row masks. Including the entire JSON object can make colours part of the question.',
  },
);

test(
  'Every fact that changes the moves changes the key',
  () => {
    const a = view(mini, 'S', 'TL', 'I', true);
    const unique = new Set([subject.stateKey(a, 2), subject.stateKey(a, 3)]);
    for (const patch of [
      { piece: { ...a.piece, col: 2 } },
      { piece: { ...a.piece, row: 1 } },
      { piece: { ...a.piece, rotation: 1 } },
      { piece: createPiece('J') },
      { hold: null },
      { canHold: false },
      { next: ['L', 'T'] },
      { grid: boardFrom([...mini].reverse()) },
    ]) {
      unique.add(subject.stateKey({ ...a, ...patch }, 2));
    }
    expect(unique.size).toBe(10);
  },
  { hint: 'Include the active pose, hold permission, remaining horizon and ordered preview.' },
);

test(
  'Remembering failures can settle the same puzzle with fewer expansions',
  () => {
    const v = view(['####......', '####......'], 'J', 'LT');
    const a = subject.shortFinish(v, 3, 80, false);
    const b = subject.shortFinish(v, 3, 80);
    expect([a.status, b.status]).toEqual(['none', 'none']);
    expect(a.hits).toBe(0);
    expect(b.hits).toBeGreaterThan(0);
    expect(b.used).toBeLessThan(a.used);
    expect(subject.shortFinish(v, 3, b.used, false).status).toBe('limit');
  },
  {
    hint: 'Compare the same generator and the same horizon. Activate the fifth argument on only one run.',
  },
);

test(
  'A real four-turn finish survives the faster generator',
  () => {
    const v = view(Array(4).fill('######....'), 'T', 'JSL', 'I', true);
    const out = subject.shortFinish(v, 4, 80);
    expect(out.status).toBe('solved');
    expect(out.plan.at(-1).perfect).toBe(true);
  },
  { hint: 'Keep the legal hold branch inside offers when you switch to straightDrops.' },
);
