import { expect } from 'expect';
import * as subject from '../src/evidence.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}
import { landingKey } from '../cpu/straight.js';

test(
  'The evidence follows a successful turn, slide and downward step',
  () => {
    const { grid, piece } = view();
    const turned = subject.advance(grid, { piece, turned: false, kicked: false }, 'half');
    expect(turned?.turned).toBe(true);
    expect(turned.kicked).toBe(false);
    expect(turned.piece.rotation).toBe(2);
    for (const input of ['left', 'right', 'down']) {
      const step = subject.advance(grid, { ...turned, kicked: true }, input);
      expect([step.turned, step.kicked, step.spin]).toEqual([false, false, undefined]);
    }
    expect(piece.rotation).toBe(0);
  },
  {
    hint: 'Use a fresh scratch object for each move. Read the flags from that object after success.',
  },
);

test(
  'A falling hard drop erases a turn',
  () => {
    const { grid, piece } = view(mini, 'S');
    const a = subject.trace(grid, piece, ['left', 'cw', 'drop']);
    expect(a).toMatchObject({ spin: 'none', turned: false, kicked: false });
    expect(a.piece.row).toBe(17);
  },
  { hint: 'Get the distance before replacing the piece and clear both flags when it moves.' },
);

test(
  'Same cells, different reward',
  () => {
    const { grid, piece } = view(mini, 'S');
    const a = subject.trace(grid, piece, ['left', 'cw', 'drop']);
    const b = subject.trace(grid, piece, [...Array(17).fill('down'), 'cw', 'drop']);
    expect(b?.spin).toBe('mini');
    expect(landingKey(b.piece)).toBe(landingKey(a.piece));
    expect(b).toMatchObject({ spin: 'mini', turned: true, kicked: true });
  },
  { hint: 'A zero drop still remembers the turn that kicked the S into place.' },
);

test(
  'An overhang gives a real full spin without changing the board',
  () => {
    const { grid, piece } = view(triple);
    const moves = ['left', 'left', ...Array(15).fill('down'), 'right', 'ccw', 'drop'];
    const before = JSON.stringify([grid, piece, moves]);
    const result = subject.trace(grid, piece, moves);
    expect(result?.spin).toBe('full');
    expect(JSON.stringify([grid, piece, moves])).toBe(before);
  },
  { hint: 'Run the movements on trial states. Ask spinKind just before locking.' },
);

test(
  'An illegal route gets no result',
  () => {
    const { grid, piece } = view();
    for (const route of [
      [],
      ['down'],
      ['drop', 'drop'],
      ['hold', 'drop'],
      ['oops', 'drop'],
      [...Array(8).fill('right'), 'drop'],
    ]) {
      expect(subject.trace(grid, piece, route)).toBeNull();
    }
  },
  { hint: 'Refuse invalid moves, premature drops and routes with no ending drop.' },
);
