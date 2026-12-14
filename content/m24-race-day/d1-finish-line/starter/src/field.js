// The adapter for our earlier game, timing and headroom courses.
// Both human and CPU inputs go through the original movement functions.
import { seededGame, move } from '../cpu/turn.js';
import { collides, dropDistance } from '../engine/collision.js';
import { gameState, holdPiece, takeEvents, update } from '../engine/game.js';
import { handleKey, releaseKey } from '../engine/input.js';
import { release } from '../studio/resolve.js';
import { inDanger, rescue } from '../studio/headroom.js';

export function field(seed) {
  const game = seededGame(seed);
  game.clearDelay = game.entryDelay = 0;
  game.repeatDelay = 130;
  game.repeatInterval = 28;
  game.softDropInterval = 24;
  return game;
}

export function letGo(game) {
  game.moveDir = game.moveTimer = 0;
  game.softDrop = false;
}

// Only use this at a piece boundary. Ejecting an occupied row is irreversible.
// A blocked fresh spawn still gets the one-row rescue from Game feel studio.
export function install(game, change) {
  game.grid = change.grid;
  if (game.over || change.overflow) {
    game.over = true;
    return false;
  }
  game.over = collides(game.grid, game.piece);
  if (game.over) rescue(game);
  return !game.over;
}

export function act(game, key = null, dt = 0, frozen = false) {
  if (key?.startsWith('up:')) {
    releaseKey(game, key.slice(3));
    return null;
  }
  if (gameState(game) !== 'playing') return null;
  const danger = inDanger(game.grid);
  const combo = game.combo;
  const distance = key === ' ' ? dropDistance(game.grid, game.piece) : 0;
  if (key !== null) handleKey(game, key);
  else if (!frozen) update(game, dt);
  else {
    // No gravity or automatic lock. Left and right still repeat. Soft drop
    // still uses the student's normal interval and resets its clock on press.
    const interval = game.dropInterval;
    const lock = game.lockDelay;
    game.dropInterval = game.lockDelay = Infinity;
    update(game, dt);
    game.dropInterval = interval;
    game.lockDelay = lock;
    game.lockTimer = 0;
    if (!game.softDrop) game.dropTimer = 0;
  }
  // A no-clear already spawned. A clear hasn't yet.
  if (game.over) rescue(game);
  const note = game.over ? takeEvents(game)[0] : release(game);
  if (game.over && rescue(game)) update(game, 0);
  if (!note) return null;
  return {
    ...note,
    cells: note.cells ?? [],
    distance,
    clutch: danger && note.rows > 0,
    lost: note.combo ? 0 : combo,
  };
}

// Apply one step of a CPU route. Keep the drop separate so that it goes
// through act and produces the same event as the space bar.
export function command(game, input) {
  if (input === 'drop') return act(game, ' ');
  const ok = input === 'hold' ? holdPiece(game) : move(game, input);
  if (game.over) rescue(game);
  return ok && !game.over ? true : false;
}
