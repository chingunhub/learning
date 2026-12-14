import { takeNext } from './bag.js';
import { collides, dropDistance } from './collision.js';
import { DROP_INTERVAL, LOCK_DELAY, MAX_LOCK_RESETS } from './config.js';
import { clearRows, createGrid, lockPiece } from './grid.js';
import { findKick, kicksFor } from './kicks.js';
import { createPiece } from './pieces.js';
import { rotateLeft, rotateRight } from './rotate.js';

export function createGame(random = Math.random) {
  const queue = [];
  return {
    grid: createGrid(),
    random,
    piece: createPiece(takeNext(queue, random)),
    queue,
    dropTimer: 0,
    dropInterval: DROP_INTERVAL,
    lines: 0,
    over: false,
    hold: null,
    canHold: true,
    lockTimer: 0,
    lockResets: 0,
    lockDelay: LOCK_DELAY,
  };
}

function restartLock(game) {
  if (game.lockTimer > 0 && game.lockResets <= MAX_LOCK_RESETS) {
    game.lockTimer = 0;
    game.lockResets += 1;
  }
}

export function tryMove(game, dRow, dCol) {
  const moved = { ...game.piece, row: game.piece.row + dRow, col: game.piece.col + dCol };
  if (collides(game.grid, moved)) return false;
  game.piece = moved;
  restartLock(game);
  return true;
}

export function tryRotate(game, direction) {
  const shape = direction === 1 ? rotateRight(game.piece.shape) : rotateLeft(game.piece.shape);
  const to = (game.piece.rotation + direction + 4) % 4;
  const turned = { ...game.piece, shape, rotation: to };
  const placed = findKick(game.grid, turned, kicksFor(game.piece, to));
  if (placed === null) return false;
  game.piece = placed;
  restartLock(game);
  return true;
}

function spawn(game, type) {
  game.piece = createPiece(type);
  game.lockTimer = 0;
  game.lockResets = 0;
  if (collides(game.grid, game.piece)) game.over = true;
}

export function landPiece(game) {
  lockPiece(game.grid, game.piece);
  game.lines += clearRows(game.grid);
  spawn(game, takeNext(game.queue, game.random));
  game.canHold = true;
}

export function holdPiece(game) {
  if (game.over || !game.canHold) return false;
  const held = game.hold;
  game.hold = game.piece.type;
  spawn(game, held === null ? takeNext(game.queue, game.random) : held);
  game.canHold = false;
  return true;
}

export function hardDrop(game) {
  if (game.over) return;
  tryMove(game, dropDistance(game.grid, game.piece), 0);
  landPiece(game);
  game.dropTimer = 0;
}

export function update(game, dt) {
  if (game.over) return;

  if (dropDistance(game.grid, game.piece) === 0) {
    game.dropTimer = 0;
    game.lockTimer += dt;
    if (game.lockTimer >= game.lockDelay) landPiece(game);
    return;
  }

  game.lockTimer = 0;
  game.dropTimer += dt;
  while (game.dropTimer >= game.dropInterval) {
    game.dropTimer -= game.dropInterval;
    if (!tryMove(game, 1, 0)) break;
  }
}
