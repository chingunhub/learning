import { expect } from 'expect';
import * as collision from '../src/collision.js';
import {
  BACK_TO_BACK_FACTOR,
  COLS,
  COMBO_POINTS,
  LINE_POINTS,
  MINI_SPIN_POINTS,
  PERFECT_CLEAR_POINTS,
  ROWS,
  SPIN_POINTS,
} from '../src/config.js';
import * as gameFile from '../src/game.js';
import * as pieces from '../src/pieces.js';
import { createRandom } from '../src/random.js';
import * as rotate from '../src/rotate.js';
import * as score from '../src/score.js';

const BLOCK = '#f2a65a';
const B = ROWS - 1;

/** A well from text: the lines are its bottom rows, '#' is a block. */
function well(lines = []) {
  const grid = Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
  lines.forEach((line, i) => [...line].forEach((ch, col) => ch === '#' && (grid[ROWS - lines.length + i][col] = BLOCK)));
  return grid;
}
function make(type, facing, row, col) {
  let shape = pieces.SHAPES[type];
  for (let i = 0; i < facing; i++) shape = rotate.rotateRight(shape);
  return { ...pieces.createPiece(type), shape, rotation: facing, row, col };
}
function makeGame(piece, grid = well()) {
  const game = gameFile.createGame(createRandom(81));
  gameFile.startGame(game);
  game.grid = grid;
  game.piece = piece;
  game.clearDelay = 30;
  game.entryDelay = 0;
  return game;
}
/** Land the piece in play, sit through the beat, and return the note it left. */
function land(game) {
  gameFile.landPiece(game);
  for (let t = 0; t < 80; t += 10) gameFile.update(game, 10);
  const events = gameFile.takeEvents(game);
  return events[events.length - 1];
}
/** One stray block high up, so a clear does not leave the well empty. */
const LEFTOVER = '.........#';
// An S-shaped slot at the bottom left. An S in it hooks under the stack: it can't be lifted out.
const SLOT = ['##..######', '#..#######'];
const sInSlot = () => make('S', 2, B - 2, 1);
// A notch with straight sides and a hole beneath it. An S lying in it is snug, and open above.
const NOTCH = ['###..#####', '####.#####'];
const sInNotch = () => make('S', 0, B - 2, 3);
/** `rows` rows, full but for column 0, and a long piece standing in the gap. */
function fourRows(game, rows = 4) {
  game.grid = well([LEFTOVER, '..........', '..........', '..........', '..........', '..........', ...Array.from({ length: rows }, () => '.#########')]);
  game.piece = make('I', 1, B - 3, -2);
  game.lastTurn = false;
}

// ---------- spinKind ----------

test('spinKind is none when the last action was not a turn', () => {
  expect(collision.spinKind(well(SLOT), sInSlot(), false, true)).toBe('none');
}, { hint: 'Add spinKind(grid, piece, lastTurn, kicked) to src/collision.js and export it. Its first check: if lastTurn is false, return \'none\'.' });

test('a piece sealed in on both sides and above is a full spin', () => {
  expect(collision.spinKind(well(SLOT), sInSlot(), true, true)).toBe('full');
  expect(collision.spinKind(well(SLOT), sInSlot(), true, false)).toBe('full');
}, { hint: 'Blocked one column left, one column right and one row up: return \'full\', whether or not the turn was kicked.' });

test('snug and open above is a mini spin, if the turn was kicked', () => {
  expect(collision.spinKind(well(NOTCH), sInNotch(), true, true)).toBe('mini');
}, { hint: 'Blocked on both sides, free to move up, and kicked is true: return \'mini\'.' });

test('snug and open above is nothing, if the piece turned on the spot', () => {
  expect(collision.spinKind(well(NOTCH), sInNotch(), true, false)).toBe('none');
}, { hint: 'A piece that turned in place into an open-topped gap could have been dropped in. Without a kick it is \'none\'.' });

test('a piece with room on either side is not a spin, whatever is above it', () => {
  const roof = ['##########', '..........', '..........'];
  expect(collision.spinKind(well(roof), make('T', 0, B - 1, 3), true, true)).toBe('none');
  // Against the left wall, with room on the right.
  expect(collision.spinKind(well(roof), make('O', 0, B - 1, 0), true, true)).toBe('none');
}, { hint: 'Check both sides first. If the piece could move left, or could move right, the answer is \'none\' before you look upwards.' });

test('spinKind changes nothing', () => {
  const grid = well(SLOT);
  const before = JSON.stringify(grid);
  const piece = sInSlot();
  collision.spinKind(grid, piece, true, true);
  expect(JSON.stringify(grid)).toBe(before);
  expect(piece).toEqual(sInSlot());
}, { hint: 'Ask collides about copies of the piece, one cell over each way.' });

// ---------- lastKicked ----------

test('a turn records whether it was kicked', () => {
  const open = makeGame(make('T', 0, 6, 3));
  expect(open.lastKicked).toBe(false);
  gameFile.tryRotate(open, 1);
  expect(open.lastKicked).toBe(false); // it turned on the spot
  const floor = makeGame(make('T', 0, B - 1, 3));
  gameFile.tryRotate(floor, 1);
  expect(floor.lastKicked).toBe(true); // lifted and shifted to fit
  gameFile.tryRotate(floor, -1);
  expect(floor.lastKicked).toBe(false); // the turn back has room
}, { hint: 'createGame gets lastKicked: false. In tryRotate, after a turn has worked: game.lastKicked is true when the placed piece\'s row or col differs from the piece that was first tried.' });

test('a new piece starts with lastKicked false', () => {
  const game = makeGame(make('T', 0, B - 1, 3));
  gameFile.tryRotate(game, 1);
  expect(game.lastKicked).toBe(true);
  land(game);
  expect(game.lastKicked).toBe(false);
}, { hint: 'Where a new piece comes into play and lastTurn is set to false, set lastKicked to false as well.' });

// ---------- words, not true and false ----------

test('isDifficult takes the spin as a word', () => {
  expect(score.isDifficult(4, 'none')).toBe(true);
  expect(score.isDifficult(2, 'full')).toBe(true);
  expect(score.isDifficult(1, 'mini')).toBe(true);
  expect(score.isDifficult(3, 'none')).toBe(false);
  expect(score.isDifficult(0, 'full')).toBe(false);
  expect(score.isDifficult(0, 'mini')).toBe(false);
}, { hint: 'In src/score.js: cleared === 4, or rows were cleared and spin !== \'none\'. The word \'none\' counts as true in an if, so compare it by name.' });

test('spinPoints pays by the kind of spin', () => {
  for (let rows = 0; rows <= 3; rows++) {
    expect(score.spinPoints('full', rows)).toBe(SPIN_POINTS[rows]);
    expect(score.spinPoints('mini', rows)).toBe(MINI_SPIN_POINTS[rows]);
    expect(score.spinPoints('none', rows)).toBe(0);
  }
}, { hint: 'Add spinPoints(spin, cleared) to src/score.js and export it: SPIN_POINTS for \'full\', MINI_SPIN_POINTS for \'mini\', 0 for \'none\'.' });

// ---------- the note ----------

test('a new game has no notes, and a chain of 0', () => {
  const game = gameFile.createGame(createRandom(1));
  expect(game.events).toEqual([]);
  expect(game.backToBack).toBe(0);
}, { hint: 'In createGame: events: [] and backToBack: 0.' });

test('every landing leaves one note, describing the piece and what it did', () => {
  const game = makeGame(make('T', 0, B - 1, 3));
  const note = land(game);
  expect(note).toEqual({
    kind: 'landing',
    type: 'T',
    shape: pieces.SHAPES.T,
    color: pieces.createPiece('T').color,
    row: B - 1,
    col: 3,
    rows: 0,
    spin: 'none',
    combo: 0,
    chain: 0,
    broke: 0,
    perfect: false,
    points: 0,
  });
}, { hint: 'At the end of the scoring for a landing, push an object onto game.events with the fields in the brief. Read type, shape, color, row and col from the locked piece before the next one is placed.' });

test('takeEvents hands the notes over once', () => {
  const game = makeGame(make('T', 0, B - 1, 3));
  gameFile.landPiece(game);
  const first = gameFile.takeEvents(game);
  expect(first.length).toBe(1);
  expect(gameFile.takeEvents(game)).toEqual([]);
  expect(game.events).toEqual([]);
  expect(first.length).toBe(1); // the list that was handed over is not emptied behind your back
}, { hint: 'takeEvents keeps hold of game.events, puts a new empty array in its place, and returns the old one. Emptying the same array with length = 0 would empty the list you just returned.' });

test('a full spin is noted, and scored from SPIN_POINTS', () => {
  const game = makeGame(sInSlot(), well([LEFTOVER, '..........', ...SLOT]));
  game.lastTurn = true;
  game.lastKicked = true;
  const note = land(game);
  expect({ spin: note.spin, rows: note.rows, chain: note.chain }).toEqual({ spin: 'full', rows: 2, chain: 1 });
  expect(note.points).toBe(LINE_POINTS[2] + SPIN_POINTS[2]);
  expect(game.score).toBe(LINE_POINTS[2] + SPIN_POINTS[2]);
  expect(game.spins).toBe(1);
}, { hint: 'landPiece asks spinKind for a word and keeps it across the beat. The scoring adds spinPoints(spin, cleared) when the word is not \'none\'.' });

test('a mini spin is noted, scored from MINI_SPIN_POINTS, and starts a chain', () => {
  const game = makeGame(sInNotch(), well([LEFTOVER, '..........', ...NOTCH]));
  game.lastTurn = true;
  game.lastKicked = true;
  const note = land(game);
  expect({ spin: note.spin, rows: note.rows, chain: note.chain }).toEqual({ spin: 'mini', rows: 1, chain: 1 });
  expect(note.points).toBe(LINE_POINTS[1] + MINI_SPIN_POINTS[1]);
  expect(game.spins).toBe(1);
}, { hint: 'A mini spin that clears rows is a difficult clear: isDifficult(cleared, \'mini\') is true, so the chain goes up.' });

test('an ordinary landing is not a spin, and is not scored as one', () => {
  const game = makeGame(sInNotch(), well([LEFTOVER, '..........', ...NOTCH]));
  game.lastTurn = false;
  const note = land(game);
  expect({ spin: note.spin, chain: note.chain }).toEqual({ spin: 'none', chain: 0 });
  expect(note.points).toBe(LINE_POINTS[1]);
  expect(game.spins).toBe(0);
}, { hint: 'When spinKind says \'none\', nothing is added for a spin and game.spins does not move. Check every place that used to test if (spin).' });

// ---------- the chain as a count ----------

test('the chain counts difficult clears, and the bonus starts with the second', () => {
  const game = makeGame(make('T', 0, 5, 3));
  const seen = [];
  for (let i = 0; i < 3; i++) {
    fourRows(game);
    const note = land(game);
    seen.push([note.chain, note.points]);
  }
  expect(seen).toEqual([
    [1, LINE_POINTS[4]],
    [2, Math.round((LINE_POINTS[4] + COMBO_POINTS) * BACK_TO_BACK_FACTOR)],
    [3, Math.round((LINE_POINTS[4] + COMBO_POINTS * 2) * BACK_TO_BACK_FACTOR)],
  ]);
  expect(game.backToBack).toBe(3);
}, { hint: 'game.backToBack is a number now. A difficult clear adds one. The bonus applies when the count was above 0 before this clear.' });

test('a landing that clears nothing leaves the chain alone', () => {
  const game = makeGame(make('T', 0, 5, 3));
  fourRows(game);
  land(game);
  game.grid = well();
  game.piece = make('O', 0, 6, 4);
  const note = land(game);
  expect({ chain: note.chain, broke: note.broke }).toEqual({ chain: 1, broke: 0 });
  expect(game.backToBack).toBe(1);
}, { hint: 'Only a landing that clears rows touches game.backToBack.' });

test('an easy clear ends the chain, and the note says how long it was', () => {
  const game = makeGame(make('T', 0, 5, 3));
  fourRows(game);
  land(game);
  fourRows(game);
  land(game);
  fourRows(game, 2); // two rows with a long piece: an easy clear
  const note = land(game);
  expect({ rows: note.rows, chain: note.chain, broke: note.broke }).toEqual({ rows: 2, chain: 0, broke: 2 });
  expect(game.backToBack).toBe(0);
  fourRows(game, 1);
  expect(land(game).broke).toBe(0); // nothing left to break
}, { hint: 'On an easy clear: put the old count in broke, then set game.backToBack to 0. A chain that was already 0 breaks nothing.' });

test('the note carries the combo, the points and a perfect clear', () => {
  const game = makeGame(make('O', 0, B - 1, 0), well(['..########', '..########']));
  game.combo = 3;
  game.level = 2;
  game.lines = 10;
  const note = land(game);
  expect({ rows: note.rows, combo: note.combo, perfect: note.perfect }).toEqual({ rows: 2, combo: 4, perfect: true });
  expect(note.points).toBe((LINE_POINTS[2] + COMBO_POINTS * 3 + PERFECT_CLEAR_POINTS) * 2);
  expect(game.score).toBe(note.points);
}, { hint: 'combo is game.combo after this landing, and points is exactly what the landing added to game.score: the sum times the level the piece was played at.' });

// ---------- describeLanding ----------

const note = (over) => ({ kind: 'landing', type: 'T', rows: 0, spin: 'none', combo: 0, chain: 0, broke: 0, perfect: false, points: 0, ...over });

test('describeLanding names ordinary clears', () => {
  expect(score.describeLanding(note({ rows: 1, combo: 1 }))).toEqual(['SINGLE']);
  expect(score.describeLanding(note({ rows: 2, combo: 1 }))).toEqual(['DOUBLE']);
  expect(score.describeLanding(note({ rows: 3, combo: 1 }))).toEqual(['TRIPLE']);
  expect(score.describeLanding(note({ rows: 4, combo: 1, chain: 1 }))).toEqual(['QUAD']);
}, { hint: 'Add describeLanding(landing) to src/score.js and export it. With no spin and some rows, the first line is CLEAR_NAMES[landing.rows].' });

test('describeLanding has nothing to say about an ordinary landing', () => {
  expect(score.describeLanding(note({}))).toEqual([]);
}, { hint: 'No spin, no rows, no chain, no combo: return an empty list.' });

test('describeLanding names spins with the piece\'s letter and the clear', () => {
  expect(score.describeLanding(note({ spin: 'full', rows: 2, combo: 1, chain: 1 }))).toEqual(['T-SPIN DOUBLE']);
  expect(score.describeLanding(note({ spin: 'full', rows: 3, type: 'L', combo: 1, chain: 1 }))).toEqual(['L-SPIN TRIPLE']);
  expect(score.describeLanding(note({ spin: 'mini', rows: 1, type: 'S', combo: 1, chain: 1 }))).toEqual(['MINI S-SPIN SINGLE']);
}, { hint: 'For a spin: \'MINI\' if it was a mini, then `${landing.type}-SPIN`, then the name of the clear, joined with single spaces.' });

test('a spin that clears nothing is still named, with no stray spaces', () => {
  expect(score.describeLanding(note({ spin: 'full' }))).toEqual(['T-SPIN']);
  expect(score.describeLanding(note({ spin: 'mini', type: 'Z' }))).toEqual(['MINI Z-SPIN']);
}, { hint: 'CLEAR_NAMES[0] is an empty string. Drop the empty parts before joining, or the line ends with a space.' });

test('describeLanding adds the chain and the combo from 2 upwards', () => {
  expect(score.describeLanding(note({ rows: 4, combo: 1, chain: 2 }))).toEqual(['QUAD', 'BACK-TO-BACK x2']);
  expect(score.describeLanding(note({ rows: 1, combo: 2 }))).toEqual(['SINGLE', '2 COMBO']);
  expect(score.describeLanding(note({ spin: 'full', rows: 2, combo: 5, chain: 7 }))).toEqual(['T-SPIN DOUBLE', 'BACK-TO-BACK x7', '5 COMBO']);
  expect(score.describeLanding(note({ rows: 4, combo: 1, chain: 1 }))).toEqual(['QUAD']);
}, { hint: 'After the first line: \'BACK-TO-BACK x\' + chain when chain is 2 or more, then combo + \' COMBO\' when combo is 2 or more. A chain or combo of 1 is not announced.' });

test('describeLanding ends with a perfect clear', () => {
  expect(score.describeLanding(note({ rows: 2, combo: 1, perfect: true }))).toEqual(['DOUBLE', 'PERFECT CLEAR']);
  expect(score.describeLanding(note({ rows: 4, combo: 3, chain: 2, perfect: true }))).toEqual(['QUAD', 'BACK-TO-BACK x2', '3 COMBO', 'PERFECT CLEAR']);
}, { hint: 'The last line, when landing.perfect is true, is \'PERFECT CLEAR\'.' });

test('describeLanding does not change the note', () => {
  const landing = note({ spin: 'full', rows: 2, combo: 2, chain: 2 });
  const before = JSON.stringify(landing);
  score.describeLanding(landing);
  expect(JSON.stringify(landing)).toBe(before);
}, { hint: 'It only reads the note and builds a new list.' });

test('a real kicked turn into the notch is a mini spin, start to finish', () => {
  // An S standing beside the notch, at rest. Turned counter-clockwise, it is kicked one column right, into it.
  const game = makeGame(make('S', 1, B - 2, 2), well([LEFTOVER, '..........', ...NOTCH]));
  expect(gameFile.tryRotate(game, -1)).toBe(true);
  expect({ row: game.piece.row, col: game.piece.col, kicked: game.lastKicked }).toEqual({ row: B - 2, col: 3, kicked: true });
  const landing = land(game);
  expect(landing.spin).toBe('mini');
  expect(score.describeLanding(landing)).toEqual(['MINI S-SPIN SINGLE']);
}, { hint: 'tryRotate records lastTurn and lastKicked, landPiece hands both to spinKind, and the note carries the answer.' });

test('the game describes a real landing', () => {
  const game = makeGame(sInSlot(), well([LEFTOVER, '..........', ...SLOT]));
  game.lastTurn = true;
  game.lastKicked = true;
  game.backToBack = 1;
  game.combo = 1;
  expect(score.describeLanding(land(game))).toEqual(['S-SPIN DOUBLE', 'BACK-TO-BACK x2', '2 COMBO']);
}, { hint: 'This is the whole chain: spinKind names the spin, the scoring counts the chain and the combo, the note carries them, and describeLanding puts them into words.' });
