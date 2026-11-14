import { takeNext } from './bag.js';
import { collides, dropDistance, spinKind } from './collision.js';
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
} from './config.js';
import { clearRows, createGrid, fullRows, isEmptyGrid, lockPiece } from './grid.js';
import { findKick, HALF_KICKS, kicksFor } from './kicks.js';
import { dropIntervalFor, levelFor } from './levels.js';
import { createPiece } from './pieces.js';
import { rotateLeft, rotateRight } from './rotate.js';
import { clearScore, isDifficult, spinPoints } from './score.js';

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
    dropInterval: dropIntervalFor(1), // milliseconds one drop costs
    lines: 0, // rows cleared so far
    score: 0,
    level: 1, // worked out from the lines, after each landing
    combo: 0, // landings in a row that cleared something
    lastTurn: false, // true when the last thing that moved the piece was a turn
    lastKicked: false, // true when that turn had to be kicked to fit
    spins: 0, // how many spins have been scored
    backToBack: 0, // how many hard clears in a row, with no ordinary clear between them
    events: [], // notes about what has just happened, for whoever draws and plays sounds
    over: false, // true once a new piece has no room to start
    started: false, // true once the player has started the game
    paused: false,
    clearing: null, // during the beat after a clear: { rows, timer, spin }. Otherwise null
    clearDelay: CLEAR_DELAY, // milliseconds the beat lasts
    entryTimer: null, // during the entry delay: milliseconds so far. Otherwise null
    entryDelay: ENTRY_DELAY, // milliseconds a new piece waits before it is in play
    buffer: { turn: 0, hold: false }, // what the player asked for between pieces
    hold: null, // the letter of the piece in the pocket, or null
    canHold: true, // false from a hold until the next landing
    lockTimer: 0, // milliseconds the piece has been resting
    lockResets: 0, // how many times this piece has restarted its wait
    lockDelay: LOCK_DELAY, // milliseconds a resting piece waits before it locks
    moveDir: 0, // the held direction: -1 left, 1 right, 0 none
    moveTimer: 0, // milliseconds that direction has been held, saved up towards the next repeat
    softDrop: false, // true while the down key is held
    repeatDelay: REPEAT_DELAY, // milliseconds a direction is held before the piece starts to run
    repeatInterval: REPEAT_INTERVAL, // while it runs, milliseconds per column. 0 means instant
    softDropInterval: SOFT_DROP_INTERVAL, // while down is held, milliseconds per row. 0 means instant
  };
}

// Which state the game is in. Everything else asks this, not the flags.
export function gameState(game) {
  if (game.over) return 'over';
  if (!game.started) return 'title';
  if (game.paused) return 'paused';
  if (game.clearing) return 'clearing';
  if (game.entryTimer !== null) return 'entering';
  return 'playing';
}

// Enter: start from the title, or start afresh after the game has ended.
export function startGame(game) {
  const state = gameState(game);
  if (state === 'over') {
    // Refill the same object, so whoever is holding the game is holding the new one.
    Object.assign(game, createGame(game.random));
  }
  if (state === 'title' || state === 'over') game.started = true;
}

// P: pause while playing, resume while paused. Nothing in any other state.
export function togglePause(game) {
  const state = gameState(game);
  // Between pieces counts as play: a player who presses P in the gap means it.
  if (state === 'playing' || state === 'clearing' || state === 'entering') game.paused = true;
  if (state === 'paused') game.paused = false;
}

// A move or a turn has just worked. If the piece was waiting to lock and has budget left,
// the wait starts again.
function restartLock(game) {
  if (game.lockTimer > 0 && game.lockResets < MAX_LOCK_RESETS) {
    game.lockTimer = 0;
    game.lockResets += 1;
  }
}

// Try to move the piece by dRow rows and dCol columns. True if it moved.
export function tryMove(game, dRow, dCol) {
  // A copy of the piece where it wants to be. The real piece hasn't moved yet.
  const moved = { ...game.piece, row: game.piece.row + dRow, col: game.piece.col + dCol };
  if (collides(game.grid, moved)) return false;
  game.piece = moved;
  game.lastTurn = false; // the last thing that worked was a move
  restartLock(game);
  return true;
}

// Try to turn the piece: 1 is a quarter clockwise, -1 a quarter counter-clockwise, 2 a half turn.
// True if it turned.
export function tryRotate(game, direction) {
  // Which way it will face: round the circle 0, 1, 2, 3. A half turn is two steps round.
  const to = (game.piece.rotation + direction + 4) % 4;
  let shape;
  let kicks;
  if (direction === 2) {
    shape = rotateRight(rotateRight(game.piece.shape)); // two quarters make a half
    kicks = HALF_KICKS; // a half turn has a short list of its own
  } else {
    shape = direction === 1 ? rotateRight(game.piece.shape) : rotateLeft(game.piece.shape);
    kicks = kicksFor(game.piece, to);
  }
  // The same piece in the same place, holding the turned matrix and its new facing.
  const turned = { ...game.piece, shape, rotation: to };
  const placed = findKick(game.grid, turned, kicks);
  if (placed === null) return false;
  game.piece = placed;
  game.lastTurn = true; // the last thing that worked was a turn
  game.lastKicked = placed.row !== turned.row || placed.col !== turned.col; // did it have to move to fit?
  restartLock(game);
  return true;
}

// Bring a new piece with this letter into play, at the top.
// Used after a landing and after a hold: the rule is the same for both.
function spawn(game, type) {
  game.piece = createPiece(type);
  // A new piece starts with a fresh wait and a full budget.
  game.lockTimer = 0;
  game.lockResets = 0;
  game.lastTurn = false;
  game.lastKicked = false;
  // No room for it where it starts: the stack has reached the top.
  if (collides(game.grid, game.piece)) game.over = true;
}

// The piece in play has landed. This is the first half of a landing: lock, and look.
export function landPiece(game) {
  // Ask before locking: once the piece is in the grid, everything around it looks blocked.
  const spin = spinKind(game.grid, game.piece, game.lastTurn, game.lastKicked);
  lockPiece(game.grid, game.piece);
  const rows = fullRows(game.grid);
  if (rows.length === 0) {
    // Nothing to show off: the second half follows at once.
    finishLanding(game, spin);
    return;
  }
  // Full rows. Hold the beat, and remember what the second half will need.
  game.clearing = { rows, timer: 0, spin };
}

// The second half of a landing: clear, score, level up, and bring on the next piece.
function finishLanding(game, spin) {
  const piece = game.piece; // the piece that has just locked. It is still here until the next one is placed
  const level = game.level; // the level it was played at
  const cleared = clearRows(game.grid);
  game.lines += cleared;
  // Add this landing's points up first. They are multiplied by the level once, at the end.
  let points = 0;
  if (cleared > 0) {
    // Use the combo counter first, then count this landing into the streak.
    points += clearScore(cleared, game.combo);
    game.combo += 1;
  } else {
    game.combo = 0; // the streak is broken
  }
  if (spin !== 'none') {
    points += spinPoints(spin, cleared);
    game.spins += 1;
  }
  let broke = 0; // the length of a chain this landing ended, if it ended one
  let perfect = false;
  if (cleared > 0) {
    const difficult = isDifficult(cleared, spin);
    // A hard clear straight after a hard clear, with no ordinary clear between them.
    if (difficult && game.backToBack > 0) points = Math.round(points * BACK_TO_BACK_FACTOR);
    // Count this clear into the chain, or end the chain. A landing that clears nothing leaves it alone.
    if (difficult) {
      game.backToBack += 1;
    } else {
      broke = game.backToBack;
      game.backToBack = 0;
    }
    // The rows are gone by now, so an empty well means this clear took everything.
    perfect = isEmptyGrid(game.grid);
    if (perfect) points += PERFECT_CLEAR_POINTS;
  }
  game.score += points * level;
  // Leave a note about what happened. The rules never draw or make a sound: they only say what was.
  game.events.push({
    kind: 'landing',
    type: piece.type,
    shape: piece.shape,
    color: piece.color,
    row: piece.row,
    col: piece.col,
    rows: cleared,
    spin,
    combo: game.combo,
    chain: game.backToBack,
    broke,
    perfect,
    points: points * level,
  });
  // The piece was scored at the level it was played at. Only now does the level move on.
  game.level = levelFor(game.lines);
  game.dropInterval = dropIntervalFor(game.level);
  spawn(game, takeNext(game.queue, game.random));
  game.canHold = true; // a new piece, a new chance to hold
  // The piece is at the top, and not in play yet: the entry delay starts.
  game.entryTimer = 0;
}

// Hand over the notes made since the last time this was called, and start a fresh list.
export function takeEvents(game) {
  const events = game.events;
  game.events = [];
  return events;
}

// The entry delay is over: the waiting piece comes into play, and anything the player
// asked for while they waited happens now.
function enterPiece(game) {
  game.entryTimer = null;
  // Take what was asked for, and empty the buffer, so each request is used once.
  const { turn, hold } = game.buffer;
  game.buffer = { turn: 0, hold: false };
  // Hold first: "hold, and turn" means turn the piece that comes out.
  if (hold) holdPiece(game);
  if (turn !== 0 && !game.over) tryRotate(game, turn);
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
  const distance = dropDistance(game.grid, game.piece);
  // Only a real move counts as one. Dropping zero rows must not wipe out a turn.
  if (distance > 0) tryMove(game, distance, 0);
  game.score += HARD_DROP_POINTS * distance;
  landPiece(game);
  // The new piece gets a whole interval before its first drop.
  game.dropTimer = 0;
}

// Move the game forward by dt milliseconds.
export function update(game, dt) {
  const state = gameState(game);
  if (state === 'clearing' || state === 'entering') {
    // Between pieces a held direction keeps charging, up to the delay and no further,
    // so the next piece can set off the moment it is in play.
    if (game.moveDir !== 0) game.moveTimer = Math.min(game.moveTimer + dt, game.repeatDelay);
  }
  if (state === 'entering') {
    game.entryTimer += dt;
    if (game.entryTimer >= game.entryDelay) enterPiece(game);
    return;
  }
  if (state === 'clearing') {
    // The beat: the full rows are on screen, and nothing else happens until it is over.
    game.clearing.timer += dt;
    if (game.clearing.timer >= game.clearDelay) {
      const { spin } = game.clearing;
      game.clearing = null;
      finishLanding(game, spin);
    }
    return;
  }
  // Otherwise, time only passes while the game is being played.
  if (state !== 'playing') return;

  // A held direction: save up time, and pay for sideways moves.
  if (game.moveDir !== 0) {
    game.moveTimer += dt;
    if (game.repeatInterval === 0) {
      // Instant. "Every 0 ms" can't be paid for out of a timer, so it is said in its own words:
      // once the delay has passed, slide until a move is refused.
      if (game.moveTimer >= game.repeatDelay) {
        game.moveTimer = game.repeatDelay; // so the timer can't grow without end
        while (tryMove(game, 0, game.moveDir)) {
          // nothing to do in here: the move is the work
        }
      }
    } else {
      while (game.moveTimer >= game.repeatDelay) {
        // Take off the interval, not the delay: the first repeat waits long, the rest come quickly.
        game.moveTimer -= game.repeatInterval;
        tryMove(game, 0, game.moveDir);
      }
    }
  }

  if (dropDistance(game.grid, game.piece) === 0) {
    // Resting: the lock clock runs, and gravity has nothing to do.
    game.dropTimer = 0;
    game.lockTimer += dt;
    if (game.lockTimer >= game.lockDelay) landPiece(game);
    return;
  }

  // Falling: no wait to remember, and gravity as before.
  game.lockTimer = 0;
  if (game.softDrop && game.softDropInterval === 0) {
    // An instant soft drop: straight down to rest, in one go. It does not lock.
    // From the next update the piece is resting, and the lock clock takes over.
    tryMove(game, dropDistance(game.grid, game.piece), 0);
    game.dropTimer = 0;
    return;
  }
  game.dropTimer += dt;
  // While down is held, a drop costs less. Never more than it already did.
  const interval = game.softDrop ? Math.min(game.softDropInterval, game.dropInterval) : game.dropInterval;
  while (game.dropTimer >= interval) {
    game.dropTimer -= interval;
    // A refused drop no longer lands the piece. It has touched down; the lock clock takes over.
    if (!tryMove(game, 1, 0)) break;
  }
}
