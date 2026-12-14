import { expect } from 'expect';
import { createPiece } from '../engine/pieces.js';
import { boardFrom, scene } from '../src/scenarios.js';
import { planTurn } from '../src/plan.js';
import { rankMoves } from '../src/rank.js';
import { straightDrops } from '../src/straight.js';
import { playInputs, seededGame } from '../src/turn.js';

const well = () => ({ ...scene(1), hold: null, canHold: false, next: ['T', 'I'] });

test(
  'width zero returns a greedy root with an executable move list',
  () => {
    const v = well();
    const p = planTurn(v, 0);
    expect(p.cleared).toBe(2);
    expect(p.forecast).toBe(0);
    expect(p.total).toBe(p.value);
    const g = Object.assign(seededGame(1), { grid: v.grid, piece: v.piece });
    expect(playInputs(g, p.moves)).toBe(true);
    expect(g.grid).toEqual(p.grid);
  },
  { hint: 'Prefix the root path with its hold action if it has one. Width zero skips forecasting.' },
);

test(
  'width one forecasts the best straight drop on the winning root board',
  () => {
    const v = well();
    const p = planTurn(v, 1);
    const reply = rankMoves(p.grid, straightDrops(p.grid, createPiece('T')))[0];
    expect(p.forecast).toBe(reply.value);
    expect(p.total).toBeCloseTo(p.value + 0.5 * reply.value);
    expect(p.grid).toEqual(planTurn(v, 0).grid);
  },
  { hint: 'With one finalist the root stays the same. Spawn the next piece on its resulting grid.' },
);

test(
  'the empty-pocket branch uses the second visible letter for its reply',
  () => {
    const v = { ...well(), piece: createPiece('S'), canHold: true, next: ['O', 'I'] };
    const pre = structuredClone(v);
    const p = planTurn(v, 1);
    expect(p.moves[0]).toBe('hold');
    expect(p.cleared).toBe(2);
    expect(p.nextType).toBe('I');
    expect(p.forecast).toBe(rankMoves(p.grid, straightDrops(p.grid, createPiece('I')))[0].value);
    expect(v).toEqual(pre);
  },
  { hint: 'Each root carries its own remaining preview from turnOptions.' },
);

test(
  'when every root is doomed a real root is still returned',
  () => {
    const v = well();
    v.grid = boardFrom([]);
    v.grid[5].fill('roof');
    v.grid[1][3] = 'wall'; // I has a blocked spawn on every resulting well.
    // Leave an opening at the far wall so the existing roof row does not clear.
    v.grid[5][9] = null;
    v.next = ['I'];
    const p = planTurn(v, 3);
    expect(p.moves.at(-1)).toBe('drop');
    expect(p.forecast).toBe(-Infinity);
  },
  {
    hint: 'Distinguish a known blocked next spawn from an unknown next. Accept the first finalist even at −Infinity.',
  },
);

test(
  'an unknown next has neutral forecast and an invalid root returns null',
  () => {
    const v = { ...well(), next: [] };
    expect(planTurn(v, 3).forecast).toBe(0);
    v.grid[0][4] = 'blocked';
    expect(planTurn(v, 3)).toBeNull();
  },
  { hint: 'Check whether there is a root at all before scoring a future piece.' },
);

test(
  'a wider beam pays a small cost now to leave a better I reply',
  () => {
    const view = { ...well(), grid: scene(0).grid, piece: createPiece('L'), next: ['I'] };
    const weights = { lines: 8, height: 0.5, holes: 6, bumpiness: 0.35 };
    const narrow = planTurn(view, 1, weights);
    const wide = planTurn(view, 3, weights);
    expect(narrow.total).toBeCloseTo(-23.075, 4);
    expect(wide.value).toBeLessThan(narrow.value);
    expect(wide.total).toBeCloseTo(-22.55, 4);
    expect(wide.grid).not.toEqual(narrow.grid);
  },
  { hint: 'Evaluate every finalist on its own resulting grid and keep the highest combined total.' },
);

test(
  'a custom policy is used at both plies',
  () => {
    const p = planTurn(well(), 2, { lines: 2, height: 0, holes: 0, bumpiness: 0 });
    expect(p.value).toBe(4);
    expect(p.forecast).toBe(0);
    expect(p.total).toBe(4);
  },
  { hint: 'Forward the same weights to both calls to rankMoves. This policy only rewards cleared rows.' },
);

test(
  'equal forecast totals keep the first finalist in the learner’s own candidate order',
  () => {
    const weights = { lines: 0, height: 0, holes: 0, bumpiness: 0 };
    const view = { ...well(), canHold: true };
    const first = planTurn(view, 0, weights);
    const beam = planTurn(view, 6, weights);
    expect(beam.total).toBe(0);
    expect(beam.moves).toEqual(first.moves);
    expect(beam.grid).toEqual(first.grid);
  },
  {
    hint: 'Replace the current best only for a strictly higher total. When all weights are zero, the first root stays first.',
  },
);
