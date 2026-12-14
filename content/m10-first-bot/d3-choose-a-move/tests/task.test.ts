import { expect } from 'expect';
import { scene } from '../src/scenarios.js';
import { rankMoves } from '../src/rank.js';
import { straightDrops } from '../src/straight.js';

test(
  'the greedy bot chooses the two-line clear',
  () => {
    const { grid, piece } = scene(1);
    const ranked = rankMoves(grid, straightDrops(grid, piece));
    expect(ranked).toHaveLength(9);
    expect(ranked[0].cleared).toBe(2);
    expect(ranked[0].moves).toEqual(['drop']);
    expect(ranked[0].grid.flat().every((cell) => cell === null)).toBe(true);
  },
  { hint: 'Grade the grid returned by simulateDrop, including its cleared count.' },
);

test(
  'every revealed value uses the supplied weights on the resulting stack',
  () => {
    const { grid, piece } = scene(0);
    const weights = { lines: 3, height: 2, holes: 4, bumpiness: 5 };
    const ranked = rankMoves(grid, straightDrops(grid, piece), weights);
    const values = ranked.map((r) => {
      const heights = r.grid[0].map((_, c) =>
        r.grid.reduce((h, row, i) => (row[c] === null ? h : Math.max(h, 20 - i)), 0),
      );
      const holes = heights.reduce(
        (n, h, c) => n + r.grid.slice(20 - h).filter((row) => row[c] === null).length,
        0,
      );
      const rough = heights.slice(1).reduce((n, h, i) => n + Math.abs(h - heights[i]), 0);
      return 3 * r.cleared - 2 * heights.reduce((a, b) => a + b, 0) - 4 * holes - 5 * rough;
    });
    expect(values.length).toBeGreaterThan(1);
    expect(ranked.map((r) => r.value)).toEqual(values);
    expect(values).toEqual([...values].sort((a, b) => b - a));
  },
  { hint: 'Line clears add value. Height, holes and roughness subtract it. Sort from high to low.' },
);

test(
  'a candidate starting above its destination carries the actual lock pose',
  () => {
    const { grid, piece } = scene(1);
    const start = { ...piece, row: 6 };
    const [choice] = rankMoves(grid, [{ piece: start, moves: ['drop'] }]);
    expect(choice.piece).toEqual({ ...start, row: 18 });
    expect(choice.moves).toEqual(['drop']);
    expect(choice.cleared).toBe(2);
    expect(start.row).toBe(6);
  },
  { hint: 'Keep the moves from the input candidate and the landed piece from simulateDrop.' },
);

test(
  'ties keep candidate order and the input list stays intact',
  () => {
    const { grid, piece } = scene(1);
    const choices = straightDrops(grid, piece).reverse();
    const original = structuredClone(choices);
    const ranked = rankMoves(grid, choices, { lines: 0, height: 0, holes: 0, bumpiness: 0 });
    expect(ranked.map((r) => r.moves)).toEqual(original.map((r) => r.moves));
    expect(choices).toEqual(original);
  },
  { hint: 'Build a fresh list. A stable sort preserves input order for equal scores.' },
);

test(
  'unplayable candidates and an empty list are handled',
  () => {
    const { grid, piece } = scene(1);
    const invalid = { piece: { ...piece, col: -2 }, moves: ['drop'] };
    expect(rankMoves(grid, [invalid, ...straightDrops(grid, piece)])).toHaveLength(9);
    expect(rankMoves(grid, [])).toEqual([]);
  },
  { hint: 'Skip a null simulated outcome and keep considering the remaining candidates.' },
);
