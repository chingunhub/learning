import { expect } from 'expect';
import { createDuel, finishRound } from '../src/duel.js';
import { createPiece } from '../engine/pieces.js';
import { holdPiece } from '../engine/game.js';
import { boardFrom, scene } from '../src/scenarios.js';
import { playInputs } from '../src/turn.js';

const center = () => ({ moves: ['drop'] });
test(
  'both wells begin with identical deals and independent mutable state',
  () => {
    const { human, cpu, limit } = createDuel(31);
    expect(limit).toBe(12);
    expect(human.piece).toEqual(cpu.piece);
    expect(human.grid).not.toBe(cpu.grid);
    expect(human.random).not.toBe(cpu.random);
    const stream = (g) => {
      const letters = [];
      for (let i = 0; i < 16; i++) {
        g.grid = boardFrom([]);
        letters.push(g.piece.type);
        playInputs(g, ['drop']);
      }
      return letters;
    };
    expect(stream(human)).toEqual(stream(cpu));
  },
  { hint: 'Call seededGame(seed) twice. An object spread shares both the grid and the random closure.' },
);

test(
  'human input before committing stands, then each side locks exactly once',
  () => {
    const duel = createDuel(7, 2);
    Object.assign(duel.human, scene(1));
    holdPiece(duel.cpu);
    const active = duel.cpu.piece.type;
    let calls = 0;
    expect(
      finishRound(duel, (v) => {
        calls++;
        expect(v.piece.type).toBe(active);
        expect(v.canHold).toBe(false);
        return center();
      }),
    ).toBeNull();
    expect(calls).toBe(1);
    expect(duel.round).toBe(1);
    expect(duel.human.lines).toBe(2);
    expect(duel.cpu.lines).toBe(0);
  },
  { hint: 'Commit the current human pose. Only the CPU calls decide, with its own visible turn.' },
);

test(
  'at the limit count lines and leave a finished match unchanged',
  () => {
    for (const [left, right, expected] of [
      [5, 2, 'human'],
      [1, 4, 'cpu'],
      [2, 2, 'draw'],
    ]) {
      const duel = createDuel(4, 1);
      duel.human.lines = left;
      duel.cpu.lines = right;
      // Drop points should not break a line tie.
      duel.human.score += 999;
      expect(finishRound(duel, center)).toBe(expected);
      expect(duel.winner).toBe(expected);
      const grids = structuredClone([duel.human.grid, duel.cpu.grid]);
      expect(
        finishRound(duel, () => {
          throw Error('extra turn');
        }),
      ).toBe(expected);
      expect(duel.round).toBe(1);
      expect([duel.human.grid, duel.cpu.grid]).toEqual(grids);
    }
  },
  { hint: 'Top-outs come first, then lines at the cap. Return immediately when winner is set.' },
);

test(
  'a human top-out still grants the CPU its equal turn',
  () => {
    const duel = createDuel(5, 1);
    duel.human.over = true;
    let calls = 0;
    expect(
      finishRound(duel, () => {
        calls++;
        return center();
      }),
    ).toBe('cpu');
    expect(calls).toBe(1);
    expect(duel.cpu.grid.flat().filter(Boolean)).toHaveLength(4);
  },
  { hint: 'Evaluate the result only after both players have had their opportunity.' },
);

test(
  'a blocked CPU spawn after locking loses even when its line total is higher',
  () => {
    const duel = createDuel(1, 1);
    duel.cpu.lines = 10;
    duel.cpu.grid[0][4] = 'roof';
    duel.cpu.piece = { ...createPiece('O'), row: 8, col: 0 };
    duel.cpu.queue[0] = 'O';
    expect(finishRound(duel, center)).toBe('human');
  },
  { hint: 'A successful lock can still top out when the next piece is spawned.' },
);

test(
  'a missing or illegal CPU plan forfeits, and two losses in the same round draw',
  () => {
    expect(finishRound(createDuel(1), () => null)).toBe('human');
    expect(finishRound(createDuel(1), () => ({}))).toBe('human');
    expect(finishRound(createDuel(1), () => ({ moves: ['warp', 'drop'] }))).toBe('human');
    const duel = createDuel(1);
    duel.human.over = true;
    expect(finishRound(duel, () => null)).toBe('draw');
  },
  { hint: 'Settle the joint-loss case before the single-winner cases.' },
);

test(
  'two actual locks followed by blocked spawns share the same losing round',
  () => {
    const duel = createDuel(13, 2);
    for (const side of [duel.human, duel.cpu]) {
      side.grid[0][4] = 'roof';
      side.piece = { ...createPiece('O'), row: 8, col: 0 };
      side.queue[0] = 'O';
    }
    let calls = 0;
    expect(
      finishRound(duel, () => {
        calls++;
        return center();
      }),
    ).toBe('draw');
    expect(calls).toBe(1);
    expect(duel.round).toBe(1);
    expect(duel.human.over).toBe(true);
    expect(duel.cpu.over).toBe(true);
    for (const side of [duel.human, duel.cpu])
      expect(side.grid[19].slice(0, 2)).toEqual(Array(2).fill(side.piece.color));
  },
  {
    hint: 'If the human locks and the next spawn is blocked, the CPU still gets its complete turn. Inspect both endings afterwards.',
  },
);
