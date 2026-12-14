import { expect } from 'expect';
import * as subject from '../src/perfect.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}
import { offers } from '../src/offers.js';
import { seededGame, playInputs, readTurn } from '../cpu/turn.js';
const read = (game) => ({ ...readTurn(game), next: game.queue.slice(0, 6) });

test(
  'An immediate spin clear beats a zero search budget',
  () => {
    const v = view(['##..######', '#..#######'], 'S', 'OI');
    const m = subject.perfect(v, offers(v), 0);
    expect(m).toMatchObject({ reason: 'clear', perfect: true, spin: 'full' });
    expect(m.plan).toHaveLength(1);
    expect(subject.perfect(v, [])).toBeNull();
  },
  { hint: 'The full root list is available even on a zero forecast budget. Check it first.' },
);

test(
  'Return one move plus a multi-turn proof',
  () => {
    const v = view(['######....', '######....'], 'O', 'OJI');
    const m = subject.perfect(v, offers(v));
    expect(m?.reason).toBe('finish');
    expect(m.plan).toHaveLength(2);
    expect(m.moves).toEqual(m.plan[0].moves);
    expect(m.plan[1].perfect).toBe(true);
  },
  { hint: 'Only the first offer belongs at the top level. Keep every step inside plan.' },
);

test(
  'Use a legal fallback even when time runs out',
  () => {
    const v = view(['######....', '######....'], 'O', 'OJI');
    const m = subject.perfect(v, offers(v), 0);
    expect(m?.reason).toBe('limit');
    expect(m.plan).toEqual([]);
    expect(m.moves.at(-1)).toBe('drop');
  },
  { hint: 'A limit justifies giving up the search. Preserve the immediate choice.' },
);

test(
  'A changed board abandons the opening',
  () => {
    const v = read(seededGame(19));
    expect(subject.perfect(v, offers(v)).reason).toBe('Grace');
    v.grid[12][9] = '#999';
    const state = JSON.stringify(v);
    expect(subject.perfect(v, offers(v)).reason).toBe('stack');
    expect(JSON.stringify(v)).toBe(state);
  },
  { hint: 'Recognise the current board each time, even when a pattern worked on the last call.' },
);

test(
  'Seed 4 goes from book to proof to empty board',
  () => {
    const game = seededGame(4);
    const reasons = [];
    for (let i = 0; i < 10; i++) {
      const v = read(game);
      const choice = subject.perfect(v, offers(v));
      reasons.push(choice.reason);
      expect(playInputs(game, choice.moves)).toBe(true);
    }
    expect(reasons[0]).toBe('PCO');
    expect(reasons).toContain('finish');
    expect(reasons.at(-1)).toBe('clear');
    expect(game.grid.flat().every((c) => c === null)).toBe(true);
  },
  {
    hint: 'Keep the 48-search default, consult the book after the fast solver, and take the first move of the proof.',
  },
);
