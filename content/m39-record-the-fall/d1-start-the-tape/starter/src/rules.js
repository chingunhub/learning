// Supplied rules for this lab. The engine and CPU come from the first two courses.
import { createPiece } from '../engine/pieces.js';
import { gameState, hardDrop, holdPiece, takeEvents, tryMove, update } from '../engine/game.js';
import { dropDistance } from '../engine/collision.js';
import { move, seededGame } from '../cpu/turn.js';

export const STEP = 20; // milliseconds in a frame
export const LIMIT = 6000; // two minutes per recording
export const KEYS = ['L', 'R', 'D', 'C', 'Z', 'A', 'H', 'S', 'X'];
export const MOTION = { L: 'left', R: 'right', D: 'down', C: 'cw', Z: 'ccw', A: 'half' };
export const WIDTH = 10;
export const HEIGHT = 8; // the editable bottom of the well
export const BLANK = '.'.repeat(WIDTH);

export function validPuzzle(puzzle) {
  if (!puzzle || !Array.isArray(puzzle.rows) || puzzle.rows.length !== HEIGHT) return false;
  if (
    ![...puzzle.rows].every((row) => typeof row === 'string' && /^[.#]{10}$/.test(row) && row.includes('.'))
  )
    return false;
  const { queue, goal } = puzzle;
  if (typeof queue !== 'string' || !/^[IOTSZJL]{1,4}$/.test(queue)) return false;
  return goal === 'perfect' || (goal === 'spin' && queue.endsWith('T'));
}

export function validStart(start) {
  return (
    !!start &&
    Number.isInteger(start.seed) &&
    start.seed >= 0 &&
    start.seed <= 0xffffffff &&
    (start.rounds === undefined ||
      (start.puzzle === null && Number.isInteger(start.rounds) && start.rounds >= 1 && start.rounds <= 12)) &&
    (start.puzzle === null || validPuzzle(start.puzzle))
  );
}

export function makeWorld(start) {
  const game = seededGame(start.seed);
  const puzzle = start.puzzle;
  if (puzzle) {
    const offset = game.grid.length - HEIGHT;
    puzzle.rows.forEach((row, n) => {
      game.grid[offset + n] = [...row].map((c) => (c === '#' ? '#7194b2' : null));
    });
    game.piece = createPiece(puzzle.queue[0]);
    game.queue = [...puzzle.queue.slice(1)];
  }
  // The CPU course has a seeded bag and hold, but each turn waits for a drop.
  const rounds = start.rounds ?? null;
  return { game, puzzle, rounds, autoFall: !puzzle && !rounds, locks: 0, last: null };
}

export function finished(world) {
  return (
    world.game.over ||
    (world.rounds !== null && world.locks >= world.rounds) ||
    (world.puzzle !== null && world.locks >= world.puzzle.queue.length)
  );
}

// S slides to the floor without locking. X commits the piece.
// A puzzle uses only its printed queue, so there is no pocket or gravity.
export function applyKey(world, key) {
  const { game } = world;
  if (key === 'X') hardDrop(game);
  else if (key === 'H' && !world.puzzle) holdPiece(game);
  else if (key === 'S') {
    const distance = dropDistance(game.grid, game.piece);
    if (distance) tryMove(game, distance, 0);
  } else if (MOTION[key]) move(game, MOTION[key]);
}

// Training skips the two visual waits between pieces. Keep real scoring and rotation rules.
export function collect(world) {
  const { game } = world;
  if (gameState(game) === 'clearing') update(game, game.clearDelay);
  if (gameState(game) === 'entering') update(game, game.entryDelay);
  for (const event of takeEvents(game)) {
    if (event.kind !== 'landing') continue;
    world.last = event;
    world.locks++;
  }
}

// Small, ordered observations for comparing runs. Read the timers as well as the pixels.
export function inspect(world) {
  const g = world.game;
  return {
    stack: g.grid.map((row) => row.map((cell) => cell ?? '.').join(',')).join('/'),
    piece: g.piece.type,
    column: g.piece.col,
    row: g.piece.row,
    turn: g.piece.rotation,
    pocket: g.hold,
    available: g.canHold,
    next: g.queue.join(''),
    turned: g.lastTurn,
    kicked: g.lastKicked,
    gravity: g.dropTimer,
    lock: g.lockTimer,
    resets: g.lockResets,
    lines: g.lines,
    points: g.score,
    combo: g.combo,
    chain: g.backToBack,
    pieces: world.locks,
    spin: world.last?.spin ?? 'none',
    over: g.over,
  };
}
