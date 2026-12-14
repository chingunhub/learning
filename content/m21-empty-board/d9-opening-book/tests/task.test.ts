import { expect } from 'expect';
import * as subject from '../src/book.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}
import { seededGame, playInputs, readTurn } from '../cpu/turn.js';
import { layouts } from '../src/layouts.js';
const line = ['..........', '..........', 'OO........', 'OO....IIII'];

test(
  'Recognise an empty, partial and completed pattern',
  () => {
    expect(subject.missing(boardFrom([]), line)).toEqual(['O', 'I']);
    expect(subject.missing(boardFrom(['##........', '##........']), line)).toEqual(['I']);
    expect(subject.missing(boardFrom(line), line)).toEqual([]);
    expect(subject.missing(boardFrom(['#.........']), line)).toBeNull();
    expect(subject.missing(boardFrom(['.....#....']), line)).toBeNull();
    expect(subject.missing(boardFrom(['.....#....', ...line]), line)).toBeNull();
  },
  {
    hint: 'Every marked group must be empty or complete. A filled dot or higher block rules out the whole picture.',
  },
);

test(
  'Follow an unfamiliar diagram in the order the bag permits',
  () => {
    const v = view([], 'I', 'O');
    const result = subject.fromBook(v, [{ name: 'Trial', rows: line }]);
    expect(result?.name).toBe('Trial');
    expect(result.plan.map((m) => m.piece.type)).toEqual(['I', 'O']);
    expect(subject.missing(result.plan.at(-1).grid, line)).toEqual([]);
    expect(subject.fromBook(view([], 'T', 'O'), [{ name: 'Trial', rows: line }])).toBeNull();
  },
  {
    hint: "Filter the generator by landing cells. Don't assume a fixed letter order or a known name.",
  },
);

test(
  'Play all the way to a six-piece box with the actual pocket',
  () => {
    const game = seededGame(19);
    const v = { ...readTurn(game), next: game.queue.slice(0, 6) };
    const copy = JSON.stringify(v);
    const choice = subject.fromBook(v);
    expect(choice?.name).toBe('Grace');
    expect(choice.plan).toHaveLength(6);
    for (const m of choice.plan) expect(playInputs(game, m.moves)).toBe(true);
    expect(
      layouts.some((l) => l.name === 'Grace' && subject.missing(game.grid, l.rows)?.length === 0),
    ).toBe(true);
    expect(game.hold).toBe('T');
    expect(JSON.stringify(v)).toBe(copy);
  },
  {
    hint: 'The first available shelf may take the preview letter. Use turnOptions indirectly through offers.',
  },
);

test(
  'Only one missing piece, even with no visible successor',
  () => {
    const v = view(['##........', '##........'], 'I');
    const result = subject.fromBook(v, [{ name: 'Small', rows: line }]);
    expect(result?.plan).toHaveLength(1);
    expect(
      subject.fromBook({ ...v, grid: boardFrom(line) }, [{ name: 'Small', rows: line }]),
    ).toBeNull();
  },
  {
    hint: 'Return an empty successful tail before checking for a new view. Skip already finished patterns.',
  },
);

test(
  'A buried first piece has to wait for its shelf',
  () => {
    const target = ['..........', '...OO.....', '...OO.....', '..IIII....'];
    expect(subject.fromBook(view([], 'O', 'I'), [{ name: 'Shelf', rows: target }])).toBeNull();
    const ok = subject.fromBook(view([], 'O', 'IT', null, true), [{ name: 'Shelf', rows: target }]);
    expect(ok?.plan[0].moves[0]).toBe('hold');
    expect(ok.plan[1].piece.type).toBe('O');
  },
  { hint: 'The target represents geometry, not permission to float. Make the support first.' },
);

test(
  'the book follows the floor when the well changes height',
  () => {
    const letters = ['..........', '..........', 'OO........', 'OO........'];
    const grid = view().grid;
    expect(subject.missing(grid.slice(0, 6), letters)).toEqual(['O']);
    expect(subject.missing(grid.slice(0, 3), letters)).toBeNull();
  },
  { hint: 'The top of a diagram is grid.length minus four. Check for a negative start first.' },
);
