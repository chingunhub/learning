import { expect } from 'expect';
import * as collision from '../src/collision.js';
import { COLS, COMBO_POINTS, HARD_DROP_POINTS, LINE_POINTS, LOCK_DELAY, ROWS, SPIN_POINTS } from '../src/config.js';
import * as gameFile from '../src/game.js';
import * as input from '../src/input.js';
import { createRandom } from '../src/random.js';

const T_UP = [
  [0, 1, 0],
  [1, 1, 1],
  [0, 0, 0],
];
const T_DOWN = [
  [0, 0, 0],
  [1, 1, 1],
  [0, 1, 0],
];
const O = [
  [1, 1],
  [1, 1],
];
const BLUE = '#5aa9e6';
const BLOCK = '#f2a65a';
const B = ROWS - 1; // the bottom row

const emptyGrid = () => Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
/** A hand-made piece. `rotation` is the facing that goes with the shape: 0 for T_UP, 2 for T_DOWN. */
const piece = (shape, row, col, rotation = 0, type = 'T') => ({ type, shape: shape.map((r) => [...r]), color: BLUE, rotation, row, col });

/**
 * A T-shaped gap at the bottom of the well: three cells in the row above the bottom
 * (columns 3 to 5) and one below them (column 4). With `overhang`, a block sits above
 * the gap's right end, so a T in the gap can't be lifted out.
 */
function slotGrid({ overhang = true, fullRows = true } = {}) {
  const grid = emptyGrid();
  for (let col = 0; col < COLS; col++) {
    if (col !== 4) grid[B][col] = BLOCK;
    if (col < 3 || col > 5) grid[B - 1][col] = BLOCK;
  }
  if (overhang) grid[B - 2][5] = BLOCK;
  if (!fullRows) {
    grid[B][9] = null; // a hole in each row, well away from the gap
    grid[B - 1][9] = null;
  }
  return grid;
}
/** A T pointing down, sitting in the gap. */
const inSlot = () => piece(T_DOWN, B - 2, 3, 2);

function makeGame(p, grid = emptyGrid()) {
  const game = gameFile.createGame(createRandom(11));
  game.grid = grid;
  game.piece = p;
  return game;
}
function run(game, ms) {
  for (let t = 0; t < ms; t += 10) gameFile.update(game, 10);
}

// ---------- isWedged ----------

test('a piece in open space is not wedged', () => {
  expect(collision.isWedged(emptyGrid(), piece(T_UP, 5, 3))).toBe(false);
}, { hint: 'Add isWedged(grid, piece) to src/collision.js and export it. With room on every side, the answer is the value false.' });

test('a T under an overhang, with blocks either side, is wedged', () => {
  expect(collision.isWedged(slotGrid(), inSlot())).toBe(true);
}, { hint: 'The piece is wedged when it would collide one column left, and one column right, and one row up. Ask collides about three copies of the piece.' });

test('without the overhang it can be lifted out, so it is not wedged', () => {
  expect(collision.isWedged(slotGrid({ overhang: false }), inSlot())).toBe(false);
}, { hint: 'All three directions have to be blocked. If the piece could move up, it is not wedged: join the three checks with &&, not ||.' });

test('a piece that can slide one way is not wedged', () => {
  const freeLeft = slotGrid();
  freeLeft[B - 1][2] = null; // room to the left
  freeLeft[B][3] = null;
  expect(collision.isWedged(freeLeft, inSlot())).toBe(false);
  const freeRight = slotGrid();
  freeRight[B - 1][6] = null; // room to the right
  freeRight[B][5] = null;
  expect(collision.isWedged(freeRight, inSlot())).toBe(false);
}, { hint: 'Left and right are both checked, each with its own copy of the piece: col - 1 and col + 1.' });

test('walls count: a piece resting on the open floor is not wedged, even at a wall', () => {
  expect(collision.isWedged(emptyGrid(), piece(O, ROWS - 2, 0))).toBe(false);
  expect(collision.isWedged(emptyGrid(), piece(T_UP, ROWS - 2, 3))).toBe(false);
}, { hint: 'Down is not one of the three directions. A piece on the floor can still move sideways or up.' });

test('isWedged changes nothing', () => {
  const grid = slotGrid();
  const before = JSON.stringify(grid);
  const p = inSlot();
  collision.isWedged(grid, p);
  expect(JSON.stringify(grid)).toBe(before);
  expect(p).toEqual(inSlot());
}, { hint: 'Ask about copies: { ...piece, col: piece.col - 1 } and so on. The piece you were given keeps its place.' });

// ---------- lastTurn ----------

test('a new game has lastTurn false and no spins', () => {
  const game = gameFile.createGame(createRandom(1));
  expect({ lastTurn: game.lastTurn, spins: game.spins }).toEqual({ lastTurn: false, spins: 0 });
}, { hint: 'Add two fields to the object createGame returns: lastTurn: false and spins: 0.' });

test('a turn that works sets lastTurn', () => {
  const game = makeGame(piece(T_UP, 5, 3));
  expect(gameFile.tryRotate(game, 1)).toBe(true);
  expect(game.lastTurn).toBe(true);
}, { hint: 'In tryRotate, after the turn has worked, set game.lastTurn = true.' });

test('a move that works clears lastTurn', () => {
  for (const [dRow, dCol] of [[0, -1], [0, 1], [1, 0]]) {
    const game = makeGame(piece(T_UP, 5, 3));
    gameFile.tryRotate(game, 1);
    expect(gameFile.tryMove(game, dRow, dCol)).toBe(true);
    expect(game.lastTurn).toBe(false);
  }
}, { hint: 'In tryMove, after the move has worked, set game.lastTurn = false. That goes for left, right and down alike.' });

test('a refused move or turn leaves lastTurn as it was', () => {
  const game = makeGame(inSlot(), slotGrid());
  game.lastTurn = true;
  expect(gameFile.tryMove(game, 0, -1)).toBe(false);
  expect(gameFile.tryMove(game, 1, 0)).toBe(false);
  expect(game.lastTurn).toBe(true);
  const boxed = makeGame(piece(O, 5, 4));
  boxed.lastTurn = false;
  for (let row = 3; row < 9; row++) for (let col = 2; col < 8; col++) if (row < 5 || row > 6 || col < 4 || col > 5) boxed.grid[row][col] = BLOCK;
  gameFile.tryMove(boxed, 0, 1);
  expect(boxed.lastTurn).toBe(false);
  // A long piece standing at the bottom of a deep shaft one cell wide: no turn fits anywhere its kicks reach.
  const shaft = emptyGrid();
  for (let row = 8; row < ROWS; row++) {
    shaft[row].fill(BLOCK);
    shaft[row][4] = null;
  }
  const stuck = makeGame(piece([[0, 0, 1, 0], [0, 0, 1, 0], [0, 0, 1, 0], [0, 0, 1, 0]], ROWS - 4, 2, 1, 'I'), shaft);
  expect(gameFile.tryRotate(stuck, 1)).toBe(false);
  expect(stuck.lastTurn).toBe(false);
}, { hint: 'Only change game.lastTurn on the path where the action worked. A refused one returns false before that line.' });

test('gravity moving the piece clears lastTurn', () => {
  const game = makeGame(piece(T_UP, 5, 3));
  gameFile.tryRotate(game, 1);
  run(game, 520); // one drop
  expect(game.piece.row).toBe(6);
  expect(game.lastTurn).toBe(false);
}, { hint: 'Gravity moves the piece with tryMove, so nothing extra is needed: a piece that fell after its turn did not spin into place.' });

test('a new piece starts with lastTurn false', () => {
  const game = makeGame(piece(T_UP, ROWS - 2, 3));
  game.lastTurn = true;
  gameFile.landPiece(game);
  expect(game.lastTurn).toBe(false);
  const held = makeGame(piece(T_UP, 5, 3));
  gameFile.tryRotate(held, 1);
  gameFile.holdPiece(held);
  expect(held.lastTurn).toBe(false);
}, { hint: 'Wherever a new piece comes into play, after a landing and after a hold, set game.lastTurn = false.' });

// ---------- scoring a spin ----------

test('a turned, wedged piece that locks is a spin', () => {
  const game = makeGame(inSlot(), slotGrid({ fullRows: false }));
  game.lastTurn = true;
  gameFile.landPiece(game);
  expect(game.spins).toBe(1);
  expect(game.score).toBe(SPIN_POINTS[0]);
}, { hint: 'At the very start of landPiece, before lockPiece: const spin = game.lastTurn && isWedged(game.grid, game.piece). Later, if spin is true, add SPIN_POINTS[cleared] to the score and one to game.spins.' });

test('a spin that clears rows earns the line points and the spin bonus', () => {
  const game = makeGame(inSlot(), slotGrid());
  game.lastTurn = true;
  gameFile.landPiece(game);
  expect(game.lines).toBe(2);
  expect(game.spins).toBe(1);
  expect(game.score).toBe(LINE_POINTS[2] + SPIN_POINTS[2]);
}, { hint: 'The spin bonus is added on top of what clearScore gives. Use the number of rows cleared as the index into SPIN_POINTS, so the bonus has to be added after clearRows.' });

test('a wedged piece whose last action was not a turn is no spin', () => {
  const game = makeGame(inSlot(), slotGrid());
  game.lastTurn = false;
  gameFile.landPiece(game);
  expect(game.spins).toBe(0);
  expect(game.score).toBe(LINE_POINTS[2]);
}, { hint: 'Both conditions are needed. A piece that was slid or dropped into a tight spot was not spun in.' });

test('a turned piece that is not wedged is no spin', () => {
  const game = makeGame(inSlot(), slotGrid({ overhang: false }));
  game.lastTurn = true;
  gameFile.landPiece(game);
  expect(game.spins).toBe(0);
  expect(game.score).toBe(LINE_POINTS[2]);
}, { hint: 'Both conditions are needed. A turn in a spot the piece could be lifted out of is an ordinary turn.' });

test('an ordinary landing on the floor is no spin, even after a turn', () => {
  const game = makeGame(piece(T_UP, ROWS - 2, 3));
  game.lastTurn = true;
  gameFile.landPiece(game);
  expect({ spins: game.spins, score: game.score }).toEqual({ spins: 0, score: 0 });
}, { hint: 'Ask isWedged before lockPiece. After the piece is locked into the grid, every copy of it one cell over collides with its own blocks, and everything looks wedged.' });

test('a spin keeps the combo rules as they were', () => {
  const game = makeGame(inSlot(), slotGrid());
  game.lastTurn = true;
  game.combo = 2;
  gameFile.landPiece(game);
  expect(game.score).toBe(LINE_POINTS[2] + COMBO_POINTS * 2 + SPIN_POINTS[2]);
  expect(game.combo).toBe(3);
  const dry = makeGame(inSlot(), slotGrid({ fullRows: false }));
  dry.lastTurn = true;
  dry.combo = 2;
  gameFile.landPiece(dry);
  expect(dry.combo).toBe(0); // it cleared nothing, so the streak is broken
}, { hint: 'The combo depends only on whether rows were cleared. A spin adds its own bonus and leaves the combo logic alone.' });

// ---------- through the game ----------

test('a real turn into the slot, left to lock, scores a spin', () => {
  const game = makeGame(piece(T_UP, 5, 3), slotGrid());
  gameFile.tryRotate(game, 1); // any turn that works: the game now remembers a turn
  // Put the piece in the slot as the turn would have left it, without leaning on a kick table.
  game.piece = { ...game.piece, shape: T_DOWN.map((r) => [...r]), rotation: 2, row: B - 2, col: 3 };
  run(game, LOCK_DELAY + 20);
  expect(game.spins).toBe(1);
  expect(game.score).toBe(LINE_POINTS[2] + SPIN_POINTS[2]);
}, { hint: 'While the piece rests, nothing moves it, so game.lastTurn stays true until the lock timer lands it.' });

test('a spin followed by a hard drop still counts', () => {
  const game = makeGame(inSlot(), slotGrid());
  game.lastTurn = true;
  gameFile.hardDrop(game); // it is already resting: a drop of 0 rows
  expect(game.spins).toBe(1);
  expect(game.score).toBe(LINE_POINTS[2] + SPIN_POINTS[2]);
}, { hint: 'In hardDrop, only call tryMove when the drop distance is above 0. A move of zero rows "works", and would set lastTurn to false just before the landing.' });

test('a hard drop that really falls is not a spin', () => {
  const game = makeGame(piece(T_DOWN, 5, 3), slotGrid({ overhang: false }));
  game.lastTurn = true;
  gameFile.hardDrop(game);
  expect(game.spins).toBe(0);
  expect(game.lines).toBe(2);
  expect(game.score).toBe(HARD_DROP_POINTS * (B - 2 - 5) + LINE_POINTS[2]);
}, { hint: 'A drop of more than 0 rows is a move, and a move clears lastTurn.' });

test('sliding into the slot after a turn is not a spin', () => {
  const grid = slotGrid();
  grid[B - 1][2] = null; // open the slot to the left, so the piece can slide in from there
  grid[B][3] = null;
  grid[B - 2][2] = BLOCK;
  grid[B - 2][3] = BLOCK;
  const game = makeGame(piece(T_DOWN, B - 2, 2), grid);
  game.lastTurn = true;
  expect(gameFile.tryMove(game, 0, 1)).toBe(true);
  gameFile.landPiece(game);
  expect(game.spins).toBe(0);
}, { hint: 'The move worked, so lastTurn is false by the time the piece lands.' });

test('the keys score a spin through the same doors', () => {
  const game = makeGame(piece(T_UP, 5, 3), slotGrid());
  input.handleKey(game, 'x');
  expect(game.lastTurn).toBe(true);
  input.handleKey(game, 'ArrowLeft');
  expect(game.lastTurn).toBe(false);
}, { hint: 'Nothing changes in src/input.js. The keys already go through tryRotate and tryMove.' });
