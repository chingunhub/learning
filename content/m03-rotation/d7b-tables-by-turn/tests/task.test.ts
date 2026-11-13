import { expect } from 'expect';
import { COLS, KICKS_LONG_A, KICKS_LONG_B, KICKS_MAIN, ROWS } from '../src/config.js';
import * as gameFile from '../src/game.js';
import * as kicks from '../src/kicks.js';
import * as pieces from '../src/pieces.js';
import * as rotate from '../src/rotate.js';

const BLOCK = '#f2a65a';
const B = ROWS - 1; // the bottom row
const TURNS = ['0>1', '1>2', '2>3', '3>0', '0>3', '3>2', '2>1', '1>0'];

/** -0 and 0 are the same number to a player. Make them the same to the test. */
const plain = (list) => (Array.isArray(list) ? list.map(([dRow, dCol]) => [dRow + 0, dCol + 0]) : list);
const negated = (list) => list.map(([r, c]) => [-r + 0, -c + 0]);
const mirrored = (list) => list.map(([r, c]) => [r + 0, -c + 0]);

/** A well from text: the lines are its bottom rows, '#' is a block. */
function well(lines = []) {
  const grid = Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
  lines.forEach((line, i) => [...line].forEach((ch, col) => ch === '#' && (grid[ROWS - lines.length + i][col] = BLOCK)));
  return grid;
}
/** A piece of this type, turned clockwise to this facing, at this place. */
function make(type, facing, row, col) {
  let shape = pieces.SHAPES[type];
  for (let i = 0; i < facing; i++) shape = rotate.rotateRight(shape);
  return { ...pieces.createPiece(type), shape, rotation: facing, row, col };
}
const makeGame = (piece, grid = well()) => ({ grid, piece, dropTimer: 0, dropInterval: 500, lines: 0, over: false });
/** Turn the piece and say what happened: where it went and which way it faces. */
function turn(game, direction) {
  const before = game.piece;
  const ok = gameFile.tryRotate(game, direction);
  return { ok, facing: game.piece.rotation, kick: [game.piece.row - before.row, game.piece.col - before.col] };
}

// ---------- a facing ----------

test('a new piece faces 0', () => {
  for (const type of ['I', 'O', 'T', 'S', 'Z', 'J', 'L']) expect(pieces.createPiece(type).rotation).toBe(0);
}, { hint: 'In src/pieces.js, add rotation: 0 to the object createPiece returns.' });

// ---------- the two transforms ----------

test('negateKicks flips both numbers of every kick', () => {
  expect(plain(kicks.negateKicks([[0, 0], [0, -1], [-1, -1], [2, 0], [2, -1]]))).toEqual([[0, 0], [0, 1], [1, 1], [-2, 0], [-2, 1]]);
}, { hint: 'Add negateKicks(kicks) to src/kicks.js and export it: kicks.map(([dRow, dCol]) => [-dRow, -dCol]).' });

test('mirrorKicks flips only the sideways number', () => {
  expect(plain(kicks.mirrorKicks([[0, 0], [0, -1], [-1, -1], [2, 0], [2, -1]]))).toEqual([[0, 0], [0, 1], [-1, 1], [2, 0], [2, 1]]);
}, { hint: 'Add mirrorKicks(kicks) to src/kicks.js and export it: kicks.map(([dRow, dCol]) => [dRow, -dCol]). The row part is copied as it is.' });

test('both transforms return new lists and leave the old one alone', () => {
  for (const fn of [kicks.negateKicks, kicks.mirrorKicks]) {
    const list = [[0, 0], [1, -2], [-1, 1]];
    const out = fn(list);
    expect(list).toEqual([[0, 0], [1, -2], [-1, 1]]);
    expect(out).not.toBe(list);
    expect(out.length).toBe(3);
    expect(out[1]).not.toBe(list[1]);
  }
}, { hint: 'map builds a new array, and each entry should be a new pair. Do not change the numbers inside the pairs you were given: the base lists in config.js must stay as they are.' });

test('doing either transform twice gives the list back', () => {
  const list = [[0, 0], [1, -2], [-2, 1]];
  expect(plain(kicks.negateKicks(kicks.negateKicks(list)))).toEqual(list);
  expect(plain(kicks.mirrorKicks(kicks.mirrorKicks(list)))).toEqual(list);
  expect(kicks.negateKicks([])).toEqual([]);
}, { hint: 'Flipping a sign twice is no change. With nothing to map over, the result is an empty list.' });

// ---------- the tables ----------

test('MAIN_TABLE has a list of five for each of the eight turns', () => {
  expect(Object.keys(kicks.MAIN_TABLE).sort()).toEqual([...TURNS].sort());
  for (const key of TURNS) {
    expect(Array.isArray(kicks.MAIN_TABLE[key])).toBe(true);
    expect(kicks.MAIN_TABLE[key].length).toBe(5);
    expect(plain(kicks.MAIN_TABLE[key])[0]).toEqual([0, 0]);
  }
}, { hint: 'Export an object with eight keys, written \'0>1\', \'1>2\' and so on. Every list starts with [0, 0], because negating or mirroring [0, 0] leaves it as it is.' });

test('MAIN_TABLE: into facing 1 is the base list, out of it is the opposite', () => {
  expect(plain(kicks.MAIN_TABLE['0>1'])).toEqual(KICKS_MAIN);
  expect(plain(kicks.MAIN_TABLE['2>1'])).toEqual(KICKS_MAIN);
  expect(plain(kicks.MAIN_TABLE['1>0'])).toEqual(negated(KICKS_MAIN));
  expect(plain(kicks.MAIN_TABLE['1>2'])).toEqual(negated(KICKS_MAIN));
}, { hint: 'The two turns that end at facing 1 use KICKS_MAIN. The two that start from facing 1 use negateKicks(KICKS_MAIN).' });

test('MAIN_TABLE: facing 3 is the mirror image of facing 1', () => {
  expect(plain(kicks.MAIN_TABLE['0>3'])).toEqual(mirrored(KICKS_MAIN));
  expect(plain(kicks.MAIN_TABLE['2>3'])).toEqual(mirrored(KICKS_MAIN));
  expect(plain(kicks.MAIN_TABLE['3>0'])).toEqual(negated(mirrored(KICKS_MAIN)));
  expect(plain(kicks.MAIN_TABLE['3>2'])).toEqual(negated(mirrored(KICKS_MAIN)));
}, { hint: 'Turns into facing 3 use mirrorKicks(KICKS_MAIN). Turns out of it use that list negated: negateKicks(mirrorKicks(KICKS_MAIN)).' });

test('LONG_TABLE has the eight lists for the long piece', () => {
  const expected = {
    '0>1': KICKS_LONG_A,
    '1>0': negated(KICKS_LONG_A),
    '1>2': KICKS_LONG_B,
    '2>1': negated(KICKS_LONG_B),
    '2>3': negated(KICKS_LONG_A),
    '3>2': KICKS_LONG_A,
    '3>0': negated(KICKS_LONG_B),
    '0>3': KICKS_LONG_B,
  };
  expect(Object.keys(kicks.LONG_TABLE).sort()).toEqual([...TURNS].sort());
  for (const key of TURNS) expect({ key, list: plain(kicks.LONG_TABLE[key]) }).toEqual({ key, list: plain(expected[key]) });
}, { hint: 'Follow the brief\'s second table key by key. Only negateKicks is needed here: the long piece has no mirrored lists.' });

test('the base lists in config.js are not changed by building the tables', () => {
  expect(KICKS_MAIN).toEqual([[0, 0], [0, -1], [-1, -1], [2, 0], [2, -1]]);
  expect(KICKS_LONG_A).toEqual([[0, 0], [0, -2], [0, 1], [1, -2], [-2, 1]]);
  expect(KICKS_LONG_B).toEqual([[0, 0], [0, -1], [0, 2], [-2, -1], [1, 2]]);
}, { hint: 'negateKicks and mirrorKicks must build new pairs. If they flip the numbers inside the lists they are given, the base lists are ruined for every other turn.' });

// ---------- kicksFor ----------

test('kicksFor gives the square a single try: in place', () => {
  for (let from = 0; from < 4; from++) {
    expect(plain(kicks.kicksFor(make('O', from, 5, 4), (from + 1) % 4))).toEqual([[0, 0]]);
  }
}, { hint: 'Add kicksFor(piece, to) to src/kicks.js and export it. If piece.type is \'O\', return [[0, 0]].' });

test('kicksFor looks the long piece up in LONG_TABLE', () => {
  expect(plain(kicks.kicksFor(make('I', 0, 5, 3), 1))).toEqual(KICKS_LONG_A);
  expect(plain(kicks.kicksFor(make('I', 1, 5, 3), 2))).toEqual(KICKS_LONG_B);
  expect(plain(kicks.kicksFor(make('I', 0, 5, 3), 3))).toEqual(KICKS_LONG_B);
  expect(plain(kicks.kicksFor(make('I', 2, 5, 3), 1))).toEqual(negated(KICKS_LONG_B));
}, { hint: 'For type \'I\', return LONG_TABLE[key], where key is the text `${piece.rotation}>${to}`.' });

test('kicksFor looks every other piece up in MAIN_TABLE', () => {
  for (const type of ['T', 'S', 'Z', 'J', 'L']) {
    expect(plain(kicks.kicksFor(make(type, 0, 5, 3), 1))).toEqual(KICKS_MAIN);
    expect(plain(kicks.kicksFor(make(type, 1, 5, 3), 0))).toEqual(negated(KICKS_MAIN));
    expect(plain(kicks.kicksFor(make(type, 0, 5, 3), 3))).toEqual(mirrored(KICKS_MAIN));
    expect(plain(kicks.kicksFor(make(type, 3, 5, 3), 2))).toEqual(negated(mirrored(KICKS_MAIN)));
  }
}, { hint: 'Any type that is not \'O\' or \'I\' uses MAIN_TABLE, with the same kind of key: the piece\'s own rotation, then \'>\', then to.' });

// ---------- tryRotate: the facing ----------

test('a clockwise turn adds one to the facing, and wraps from 3 to 0', () => {
  const game = makeGame(make('T', 0, 5, 3));
  const seen = [];
  for (let i = 0; i < 5; i++) seen.push(turn(game, 1).facing);
  expect(seen).toEqual([1, 2, 3, 0, 1]);
}, { hint: 'In tryRotate: const to = (game.piece.rotation + direction + 4) % 4, and the turned piece gets rotation: to.' });

test('a counter-clockwise turn takes one away, and wraps from 0 to 3', () => {
  const game = makeGame(make('T', 0, 5, 3));
  const seen = [];
  for (let i = 0; i < 5; i++) seen.push(turn(game, -1).facing);
  expect(seen).toEqual([3, 2, 1, 0, 3]);
}, { hint: 'Without the + 4, (0 - 1) % 4 is -1 in JavaScript. Add a whole lap before taking the remainder.' });

test('the facing always matches the shape', () => {
  const game = makeGame(make('J', 0, 5, 3));
  for (const direction of [1, 1, -1, 1, 1, 1, -1, -1, -1]) {
    gameFile.tryRotate(game, direction);
    expect(game.piece.shape).toEqual(make('J', game.piece.rotation, 0, 0).shape);
  }
}, { hint: 'The shape and the rotation are set together, on the same candidate, so they can never disagree.' });

test('a turn with room does not move the piece', () => {
  for (const type of ['I', 'O', 'T', 'S', 'Z', 'J', 'L']) {
    for (const direction of [1, -1]) {
      const game = makeGame(make(type, 0, 6, 3));
      expect(turn(game, direction)).toEqual({ ok: true, facing: direction === 1 ? 1 : 3, kick: [0, 0] });
    }
  }
}, { hint: 'Every list starts with [0, 0], so a piece in open space turns in place.' });

test('a refused turn changes nothing, the facing included', () => {
  const shaft = Array.from({ length: 12 }, () => '####.#####');
  const game = makeGame(make('I', 1, B - 3, 2), well(shaft)); // standing at the bottom of a deep shaft
  expect(turn(game, 1)).toEqual({ ok: false, facing: 1, kick: [0, 0] });
  expect(turn(game, -1)).toEqual({ ok: false, facing: 1, kick: [0, 0] });
  expect(game.piece.shape).toEqual(make('I', 1, 0, 0).shape);
}, { hint: 'Set the new rotation on the candidate, not on game.piece. When findKick returns null, the candidate is thrown away and tryRotate returns false.' });

// ---------- tryRotate: the kicks ----------

test('a T lying on the floor stands up one row higher and one column over', () => {
  const right = makeGame(make('T', 0, B - 1, 3));
  expect(turn(right, 1)).toEqual({ ok: true, facing: 1, kick: [-1, -1] });
  const left = makeGame(make('T', 0, B - 1, 3));
  expect(turn(left, -1)).toEqual({ ok: true, facing: 3, kick: [-1, 1] });
}, { hint: 'tryRotate hands findKick the list from kicksFor(game.piece, to), not your old KICKS. On the floor, in place and one sideways both collide, and the third try lifts the piece.' });

test('the two directions are mirror images of each other', () => {
  // Blocks right above and right below the middle of a T: neither turn fits in place.
  const lines = ['....#.....', '..........', '..........', '....#.....', '..........'];
  const cw = turn(makeGame(make('T', 0, B - 3, 3), well(lines)), 1);
  const ccw = turn(makeGame(make('T', 0, B - 3, 3), well(lines)), -1);
  expect(cw.ok && ccw.ok).toBe(true);
  expect(cw.kick[1]).not.toBe(0);
  expect(ccw.kick).toEqual([cw.kick[0], -cw.kick[1]]);
}, { hint: 'Clockwise from facing 0 uses the base list and counter-clockwise uses its mirror image, so in a symmetrical spot the piece is kicked the same distance to opposite sides.' });

test('a turn and the turn back cancel out, kicks and all', () => {
  const game = makeGame(make('T', 0, B - 1, 3)); // on the floor: the turn is kicked
  const out = turn(game, 1);
  expect(out.kick).not.toEqual([0, 0]);
  // Turned and kicked, it now has room where it is. Box it in so the turn back needs its own kick.
  const back = turn(game, -1);
  expect(back.ok).toBe(true);
  expect(back.facing).toBe(0);
}, { hint: 'The turn back uses the negated list. Here it has room, so it turns in place; the facing must return to 0.' });

test('a T against the left wall turns either way, kicked one column right', () => {
  expect(turn(makeGame(make('T', 1, 5, -1)), 1)).toEqual({ ok: true, facing: 2, kick: [0, 1] });
  expect(turn(makeGame(make('T', 1, 5, -1)), -1)).toEqual({ ok: true, facing: 0, kick: [0, 1] });
}, { hint: 'Both turns start from facing 1, so both use the negated base list, whose second try is one column right.' });

test('a T against the right wall turns either way, kicked one column left', () => {
  expect(turn(makeGame(make('T', 3, 5, COLS - 2)), 1)).toEqual({ ok: true, facing: 0, kick: [0, -1] });
  expect(turn(makeGame(make('T', 3, 5, COLS - 2)), -1)).toEqual({ ok: true, facing: 2, kick: [0, -1] });
}, { hint: 'Turns out of facing 3 use the base list mirrored and then negated. Its second try is one column left.' });

test('the triple twist: a T drops two rows and one across, into a pocket under an overhang', () => {
  const lines = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
  const game = makeGame(make('T', 0, B - 4, 2), well(lines));
  expect(turn(game, -1)).toEqual({ ok: true, facing: 3, kick: [2, 1] });
  expect({ row: game.piece.row, col: game.piece.col }).toEqual({ row: B - 2, col: 3 });
}, { hint: 'This is the fifth try of the list for \'0>3\': the base list mirrored, whose last entry is [2, 1]. If the piece stops somewhere else, check MAIN_TABLE[\'0>3\'] and the order of its entries.' });

test('the triple twist works the other way round too', () => {
  const lines = ['.....#....', '..........', '#####.####', '#####..###', '#####.####'];
  const game = makeGame(make('T', 0, B - 4, 5), well(lines));
  expect(turn(game, 1)).toEqual({ ok: true, facing: 1, kick: [2, -1] });
  expect({ row: game.piece.row, col: game.piece.col }).toEqual({ row: B - 2, col: 4 });
}, { hint: 'The mirror image of the last test, with a clockwise turn: the fifth try of the list for \'0>1\', which is [2, -1].' });

test('an S twists down into a slot under a lip', () => {
  const lines = ['..........', '...#......', '##..######', '#..#######'];
  const game = makeGame(make('S', 1, B - 3, 0), well(lines));
  expect(turn(game, 1)).toEqual({ ok: true, facing: 2, kick: [1, 1] });
}, { hint: 'S, Z, J and L use MAIN_TABLE as well. This is the turn \'1>2\', the negated base list, on its third try.' });

test('the long piece uses its own lists at the walls', () => {
  expect(turn(makeGame(make('I', 1, 5, -2)), 1)).toEqual({ ok: true, facing: 2, kick: [0, 2] });
  expect(turn(makeGame(make('I', 1, 5, -2)), -1)).toEqual({ ok: true, facing: 0, kick: [0, 2] });
  expect(turn(makeGame(make('I', 3, 5, COLS - 2)), -1)).toEqual({ ok: true, facing: 2, kick: [0, -2] });
  expect(turn(makeGame(make('I', 1, 5, COLS - 3)), 1)).toEqual({ ok: true, facing: 2, kick: [0, -1] });
}, { hint: 'The long piece is looked up in LONG_TABLE. Standing in the first column it needs two columns of room, and its lists reach that far.' });

test('the long piece lying on the floor stands up, two rows higher', () => {
  expect(turn(makeGame(make('I', 0, B - 1, 3)), 1)).toEqual({ ok: true, facing: 1, kick: [-2, 1] });
  expect(turn(makeGame(make('I', 0, B - 1, 3)), -1)).toEqual({ ok: true, facing: 3, kick: [-2, -1] });
}, { hint: 'The last try of the long piece\'s lists for \'0>1\' and \'0>3\' lifts it two rows.' });

test('the square turns and never moves', () => {
  const game = makeGame(make('O', 0, B - 1, 0)); // in the corner, on the floor
  for (const direction of [1, 1, -1, 1]) {
    const result = turn(game, direction);
    expect(result.ok).toBe(true);
    expect(result.kick).toEqual([0, 0]);
  }
  expect(game.piece.rotation).toBe(2);
}, { hint: 'kicksFor returns [[0, 0]] for the square, so it is only ever tried in place. Its facing still counts round.' });

test('a kicked piece keeps its type and colour, and the grid is untouched', () => {
  const grid = well();
  const game = makeGame(make('T', 0, B - 1, 3), grid);
  gameFile.tryRotate(game, 1);
  expect({ type: game.piece.type, color: game.piece.color }).toEqual({ type: 'T', color: pieces.createPiece('T').color });
  expect(grid.flat().every((cell) => cell === null)).toBe(true);
  expect(pieces.createPiece('T').shape).toEqual(pieces.SHAPES.T);
}, { hint: 'Only shape, rotation, row and col differ on a turned piece. Nothing is written into the grid, and SHAPES is not changed.' });
