import { expect } from 'expect';
import { dropDistance } from '../engine/collision.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom, scene } from '../src/scenarios.js';
import { reachableDrops } from '../src/search.js';
import { landingKey, straightDrops } from '../src/straight.js';
import { afterInput } from '../src/turn.js';

function replayLanding(grid, start, moves) {
  let pose = start;
  expect(moves.at(-1)).toBe('drop');
  for (const input of moves.slice(0, -1)) {
    pose = afterInput(grid, pose, input);
    expect(pose).not.toBeNull();
  }
  return landingKey({ ...pose, row: pose.row + dropDistance(grid, pose) });
}

test(
  'open-well counts distinguish pose rotations from occupied landings',
  () => {
    for (const [type, count] of [
      ['O', 9],
      ['I', 17],
      ['T', 34],
    ]) {
      const out = reachableDrops(boardFrom([]), createPiece(type));
      expect(out).toHaveLength(count);
      expect(new Set(out.map((r) => landingKey(r.piece))).size).toBe(count);
    }
  },
  { hint: 'Visit (row, col, rotation). Emit each distinct group of four occupied cells only once.' },
);

test(
  'a square can slide under a roof that blocks a straight drop',
  () => {
    const { grid, piece } = scene(2);
    const target = landingKey({ ...piece, row: 18, col: 0 });
    expect(straightDrops(grid, piece).some((r) => landingKey(r.piece) === target)).toBe(false);
    const route = reachableDrops(grid, piece).find((r) => landingKey(r.piece) === target);
    expect(route?.moves).toContain('down');
    expect(route?.moves.at(-1)).toBe('drop');
  },
  { hint: 'A pose resting on the ground can still move sideways. Expand those neighbors too.' },
);

test(
  'every recorded input path legally replays to its advertised four cells',
  () => {
    const { grid } = scene(2);
    const start = createPiece('T');
    const snapshot = structuredClone({ grid, start });
    const choices = reachableDrops(grid, start);
    expect(choices.length).toBeGreaterThan(20);
    for (const choice of choices) {
      expect(replayLanding(grid, start, choice.moves)).toBe(landingKey(choice.piece));
    }
    expect({ grid, start }).toEqual(snapshot);
  },
  { hint: 'Record the input and the parent when you enqueue a successful move. Reverse the path once.' },
);

test(
  'a sealed chamber is absent even though a piece would fit inside it',
  () => {
    const grid = boardFrom(['##########', '..........', '..........']);
    const piece = createPiece('O');
    expect(reachableDrops(grid, piece).some((r) => r.piece.row > 15)).toBe(false);
    expect(reachableDrops(grid, { ...piece, row: 17 })).toEqual([]);
    expect(reachableDrops(grid, { ...piece, row: -5 })).toEqual([]);
    const underRoof = { ...piece, row: 18, col: 7 };
    const inside = reachableDrops(grid, underRoof);
    expect(inside).toHaveLength(9);
    for (const choice of inside) {
      expect(choice.piece.row).toBe(18);
      expect(replayLanding(grid, underRoof, choice.moves)).toBe(landingKey(choice.piece));
    }
  },
  { hint: 'Start at the actual pose. A square already under the roof can only move within that chamber.' },
);

test(
  'the S has a replayable route into the two-row kick slot',
  () => {
    const grid = boardFrom(['##..######', '#..#######']);
    const start = createPiece('S');
    const target = '18,2/18,3/19,1/19,2';
    const route = reachableDrops(grid, start).find((r) => landingKey(r.piece) === target);
    expect(route).toBeDefined();
    expect(replayLanding(grid, start, route.moves)).toBe(target);
  },
  { hint: 'Use the kicked pose returned by afterInput. Its origin can move when a turn succeeds.' },
);

test(
  'the J can turn around inside a pocket that two quarter turns cannot reach',
  () => {
    const grid = boardFrom(['.#........', '..#.#.....', '..........', '....#.....']);
    const start = createPiece('J');
    const target = '18,1/18,2/18,3/19,3';
    const choice = reachableDrops(grid, start).find((drop) => landingKey(drop.piece) === target);
    expect(choice).toBeDefined();
    expect(replayLanding(grid, start, choice.moves)).toBe(target);
  },
  {
    hint: 'Try all six entries in STEPS. A half turn has its own kick rules and does not need the intermediate quarter-turn pose to fit.',
  },
);
