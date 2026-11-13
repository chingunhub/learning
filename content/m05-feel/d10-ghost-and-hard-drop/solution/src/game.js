import { takeNext } from './bag.js';
import { collides, dropDistance } from './collision.js';
import { DROP_INTERVAL } from './config.js';
import { clearRows, createGrid, lockPiece } from './grid.js';
import { findKick, kicksFor } from './kicks.js';
import { createPiece } from './pieces.js';
import { rotateLeft, rotateRight } from './rotate.js';

// Everything the game knows, in one object.
// `random` is where its luck comes from. Leave it out and the game uses Math.random.
export function createGame(random = Math.random) {
  const queue = []; // the piece letters still to come, the next one first
  return {
    grid: createGrid(),
    random,
    // The first piece comes out of the bag like every other one.
    piece: createPiece(takeNext(queue, random)),
    queue,
    dropTimer: 0, // milliseconds saved up towards the next drop
    dropInterval: DROP_INTERVAL, // milliseconds one drop costs
    lines: 0, // rows cleared so far
    over: false, // true once a new piece has no room to start
    hold: null, // the letter of the piece in the pocket, or null
    canHold: true, // false from a hold until the next landing
  };
}

// Try to move the piece by dRow rows and dCol columns. True if it moved.
export function tryMove(game, dRow, dCol) {
  // A copy of the piece where it wants to be. The real piece hasn't moved yet.
  const moved = { ...game.piece, row: game.piece.row + dRow, col: game.piece.col + dCol };
  if (collides(game.grid, moved)) return false;
  game.piece = moved;
  return true;
}

// Try to turn the piece a quarter: 1 is clockwise, -1 is counter-clockwise. True if it turned.
export function tryRotate(game, direction) {
  const shape = direction === 1 ? rotateRight(game.piece.shape) : rotateLeft(game.piece.shape);
  // Which way it will face: one step round the circle 0, 1, 2, 3, in either direction.
  const to = (game.piece.rotation + direction + 4) % 4;
  // The same piece in the same place, holding the turned matrix and its new facing.
  const turned = { ...game.piece, shape, rotation: to };
  // Look for somewhere it fits, with the list for this piece and this turn.
  const placed = findKick(game.grid, turned, kicksFor(game.piece, to));
  if (placed === null) return false;
  game.piece = placed;
  return true;
}

// Bring a new piece with this letter into play, at the top.
// Used after a landing and after a hold: the rule is the same for both.
function spawn(game, type) {
  game.piece = createPiece(type);
  // No room for it where it starts: the stack has reached the top.
  if (collides(game.grid, game.piece)) game.over = true;
}

// The piece in play has landed. Lock, clear, spawn: in that order.
export function landPiece(game) {
  lockPiece(game.grid, game.piece);
  game.lines += clearRows(game.grid);
  spawn(game, takeNext(game.queue, game.random));
  game.canHold = true; // a new piece, a new chance to hold
}

// Swap the piece in play with the pocket. True if it happened.
export function holdPiece(game) {
  if (game.over || !game.canHold) return false;
  const held = game.hold;
  // Only the letter is kept, so the piece comes back fresh: unturned, at the top.
  game.hold = game.piece.type;
  // An empty pocket has nothing to give back, so the queue supplies the next piece.
  spawn(game, held === null ? takeNext(game.queue, game.random) : held);
  game.canHold = false;
  return true;
}

// Send the piece straight down to where it would land, and land it at once.
export function hardDrop(game) {
  if (game.over) return;
  tryMove(game, dropDistance(game.grid, game.piece), 0);
  landPiece(game);
  // The new piece gets a whole interval before its first drop.
  game.dropTimer = 0;
}

// Move the game forward by dt milliseconds.
export function update(game, dt) {
  if (game.over) return;
  game.dropTimer += dt;
  // `while`, because one long frame can be worth several drops. It stops the moment the game ends.
  while (!game.over && game.dropTimer >= game.dropInterval) {
    // Subtract instead of resetting: the leftover time counts towards the next drop.
    game.dropTimer -= game.dropInterval;
    // Gravity asks like every other move. When it's refused, the piece has landed.
    if (!tryMove(game, 1, 0)) landPiece(game);
  }
}
