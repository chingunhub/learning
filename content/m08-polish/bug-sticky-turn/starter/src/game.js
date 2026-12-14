import { takeNext } from './bag.js';
import { collides, dropDistance, isWedged } from './collision.js';
import {
  BACK_TO_BACK_FACTOR,
  CLEAR_DELAY,
  ENTRY_DELAY,
  HARD_DROP_POINTS,
  LOCK_DELAY,
  MAX_LOCK_RESETS,
  PERFECT_CLEAR_POINTS,
  REPEAT_DELAY,
  REPEAT_INTERVAL,
  SOFT_DROP_INTERVAL,
  SPIN_POINTS,
} from './config.js';
import { clearRows, createGrid, fullRows, isEmptyGrid, lockPiece } from './grid.js';
import { findKick, HALF_KICKS, kicksFor } from './kicks.js';
import { dropIntervalFor, levelFor } from './levels.js';
import { createPiece } from './pieces.js';
import { rotateLeft, rotateRight } from './rotate.js';
import { clearScore, isDifficult } from './score.js';

export function createGame(random = Math.random) {
  const queue = [];
  return {
    grid: createGrid(),
    random,
    piece: createPiece(takeNext(queue, random)),
    queue,
    dropTimer: 0,
    dropInterval: dropIntervalFor(1),
    lines: 0,
    score: 0,
    level: 1,
    combo: 0,
    lastTurn: false,
    spins: 0,
    backToBack: false,
    over: false,
    started: false,
    paused: false,
    clearing: null,
    clearDelay: CLEAR_DELAY,
    entryTimer: null,
    entryDelay: ENTRY_DELAY,
    buffer: { turn: 0, hold: false },
    hold: null,
    canHold: true,
    lockTimer: 0,
    lockResets: 0,
    lockDelay: LOCK_DELAY,
    moveDir: 0,
    moveTimer: 0,
    softDrop: false,
    repeatDelay: REPEAT_DELAY,
    repeatInterval: REPEAT_INTERVAL,
    softDropInterval: SOFT_DROP_INTERVAL,
  };
}

export function gameState(game) {
  if (game.over) return 'over';
  if (!game.started) return 'title';
  if (game.paused) return 'paused';
  if (game.clearing) return 'clearing';
  if (game.entryTimer !== null) return 'entering';
  return 'playing';
}

export function startGame(game) {
  const state = gameState(game);
  if (state === 'over') {
    Object.assign(game, createGame(game.random));
  }
  if (state === 'title' || state === 'over') game.started = true;
}

export function togglePause(game) {
  const state = gameState(game);
  if (state === 'playing' || state === 'clearing' || state === 'entering') game.paused = true;
  if (state === 'paused') game.paused = false;
}

function restartLock(game) {
  if (game.lockTimer > 0 && game.lockResets < MAX_LOCK_RESETS) {
    game.lockTimer = 0;
    game.lockResets += 1;
  }
}

export function tryMove(game, dRow, dCol) {
  const moved = { ...game.piece, row: game.piece.row + dRow, col: game.piece.col + dCol };
  if (collides(game.grid, moved)) return false;
  game.piece = moved;
  game.lastTurn = false;
  restartLock(game);
  return true;
}

export function tryRotate(game, direction) {
  const to = (game.piece.rotation + direction + 4) % 4;
  let shape;
  let kicks;
  if (direction === 2) {
    shape = rotateRight(rotateRight(game.piece.shape));
    kicks = HALF_KICKS;
  } else {
    shape = direction === 1 ? rotateRight(game.piece.shape) : rotateLeft(game.piece.shape);
    kicks = kicksFor(game.piece, to);
  }
  const turned = { ...game.piece, shape, rotation: to };
  const placed = findKick(game.grid, turned, kicks);
  if (placed === null) return false;
  game.piece = placed;
  game.lastTurn = true;
  restartLock(game);
  return true;
}

function spawn(game, type) {
  game.piece = createPiece(type);
  game.lockTimer = 0;
  game.lockResets = 0;
  game.lastTurn = false;
  if (collides(game.grid, game.piece)) game.over = true;
}

export function landPiece(game) {
  const spin = game.lastTurn && isWedged(game.grid, game.piece);
  lockPiece(game.grid, game.piece);
  const rows = fullRows(game.grid);
  if (rows.length === 0) {
    finishLanding(game, spin);
    return;
  }
  game.clearing = { rows, timer: 0, spin };
}

function finishLanding(game, spin) {
  const cleared = clearRows(game.grid);
  game.lines += cleared;
  let points = 0;
  if (cleared > 0) {
    points += clearScore(cleared, game.combo);
    game.combo += 1;
  } else {
    game.combo = 0;
  }
  if (spin) {
    points += SPIN_POINTS[cleared];
    game.spins += 1;
  }
  if (cleared > 0) {
    const difficult = isDifficult(cleared, spin);
    if (difficult && game.backToBack) points = Math.round(points * BACK_TO_BACK_FACTOR);
    game.backToBack = difficult;
    if (isEmptyGrid(game.grid)) points += PERFECT_CLEAR_POINTS;
  }
  game.score += points * game.level;
  game.level = levelFor(game.lines);
  game.dropInterval = dropIntervalFor(game.level);
  spawn(game, takeNext(game.queue, game.random));
  game.canHold = true;
  game.entryTimer = 0;
}

function enterPiece(game) {
  game.entryTimer = null;
  const { turn, hold } = game.buffer;
  if (hold) holdPiece(game);
  if (turn !== 0 && !game.over) tryRotate(game, turn);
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
  const distance = dropDistance(game.grid, game.piece);
  if (distance > 0) tryMove(game, distance, 0);
  game.score += HARD_DROP_POINTS * distance;
  landPiece(game);
  game.dropTimer = 0;
}

export function update(game, dt) {
  const state = gameState(game);
  if (state === 'clearing' || state === 'entering') {
    if (game.moveDir !== 0) game.moveTimer = Math.min(game.moveTimer + dt, game.repeatDelay);
  }
  if (state === 'entering') {
    game.entryTimer += dt;
    if (game.entryTimer >= game.entryDelay) enterPiece(game);
    return;
  }
  if (state === 'clearing') {
    game.clearing.timer += dt;
    if (game.clearing.timer >= game.clearDelay) {
      const { spin } = game.clearing;
      game.clearing = null;
      finishLanding(game, spin);
    }
    return;
  }
  if (state !== 'playing') return;

  if (game.moveDir !== 0) {
    game.moveTimer += dt;
    if (game.repeatInterval === 0) {
      if (game.moveTimer >= game.repeatDelay) {
        game.moveTimer = game.repeatDelay;
        while (tryMove(game, 0, game.moveDir)) {}
      }
    } else {
      while (game.moveTimer >= game.repeatDelay) {
        game.moveTimer -= game.repeatInterval;
        tryMove(game, 0, game.moveDir);
      }
    }
  }

  if (dropDistance(game.grid, game.piece) === 0) {
    game.dropTimer = 0;
    game.lockTimer += dt;
    if (game.lockTimer >= game.lockDelay) landPiece(game);
    return;
  }

  game.lockTimer = 0;
  if (game.softDrop && game.softDropInterval === 0) {
    tryMove(game, dropDistance(game.grid, game.piece), 0);
    game.dropTimer = 0;
    return;
  }
  game.dropTimer += dt;
  const interval = game.softDrop
    ? Math.min(game.softDropInterval, game.dropInterval)
    : game.dropInterval;
  while (game.dropTimer >= interval) {
    game.dropTimer -= interval;
    if (!tryMove(game, 1, 0)) break;
  }
}
