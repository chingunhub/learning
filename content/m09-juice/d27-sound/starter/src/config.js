// The numbers and colours the whole game shares.
// Supplied and read-only: your files import what they need from here.

export const COLS = 10; // cells across
export const ROWS = 20; // cells down
export const CELL = 30; // pixels per cell
export const GAP = 1; // pixels left unpainted on each side of a cell

export const BACKGROUND = '#141a26'; // shows through the gaps
export const EMPTY = '#1c2433'; // a cell with nothing in it

// One colour per piece.
export const COLORS = {
  I: '#f2a65a',
  O: '#7bd389',
  T: '#5aa9e6',
  S: '#f06c9b',
  Z: '#b388eb',
  J: '#f7d06b',
  L: '#4fd1c5',
};

// Time, in milliseconds.
export const DROP_INTERVAL = 500; // the piece falls one row this often
export const MAX_FRAME = 100; // a frame longer than this is counted as this long

// Kick lists, as [dRow, dCol] pairs. Each one is for a single kind of turn. The lists for
// every other turn are worked out from these three, in src/kicks.js.
// For T, S, Z, J and L, turning from lying flat (facing 0) to pointing right (facing 1):
export const KICKS_MAIN = [
  [0, 0], // in place
  [0, -1], // one left
  [-1, -1], // one left, and one up
  [2, 0], // two down
  [2, -1], // two down, and one left
];
// The long piece, turning from facing 0 to facing 1:
export const KICKS_LONG_A = [
  [0, 0],
  [0, -2],
  [0, 1],
  [1, -2],
  [-2, 1],
];
// The long piece, turning from facing 1 to facing 2:
export const KICKS_LONG_B = [
  [0, 0],
  [0, -1],
  [0, 2],
  [-2, -1],
  [1, 2],
];

// Drawing.
export const GHOST_ALPHA = 0.25; // how solid the ghost piece is drawn: 0 is invisible, 1 is solid

// Locking, in milliseconds.
export const LOCK_DELAY = 500; // how long a resting piece waits before it locks
export const MAX_LOCK_RESETS = 15; // how many times one piece may restart that wait by moving

// Held keys, in milliseconds.
export const REPEAT_DELAY = 170; // how long left or right is held before the piece starts to run
export const REPEAT_INTERVAL = 50; // while it runs, one column this often
export const SOFT_DROP_INTERVAL = 50; // while down is held, one row this often

// Points.
export const LINE_POINTS = [0, 100, 250, 450, 700]; // for clearing 0, 1, 2, 3 or 4 rows with one piece
export const COMBO_POINTS = 50; // extra, for each landing in a row that cleared something
export const HARD_DROP_POINTS = 2; // per row of a hard drop

export const SPIN_POINTS = [100, 400, 700, 1000, 1300]; // extra for a spin that cleared 0, 1, 2, 3 or 4 rows

// Levels.
export const LINES_PER_LEVEL = 10; // the level goes up each time this many lines are cleared
export const SPEED_FACTOR = 0.8; // each level's drop interval is the last one's, times this
export const MIN_DROP_INTERVAL = 50; // the drop interval never goes below this, in milliseconds

// The overlay shown when the game isn't being played.
export const VEIL = 'rgba(14, 19, 32, 0.75)'; // painted over the well
export const TEXT_COLOR = '#e8ecf5';
export const MESSAGES = {
  title: 'Press Enter to start',
  paused: 'Paused',
  over: 'Game over',
};

// The beat when rows clear.
export const CLEAR_DELAY = 250; // milliseconds full rows stay on screen, flashing, before they go
export const FLASH = '#ffffff'; // the colour they flash

// Bigger rewards.
export const BACK_TO_BACK_FACTOR = 1.5; // a hard clear straight after a hard clear is worth this much more
export const PERFECT_CLEAR_POINTS = 2000; // for a clear that leaves the well empty

// Between pieces.
export const ENTRY_DELAY = 100; // milliseconds a new piece waits at the top before it is in play

// Remembering the best game.
export const BEST_KEY = 'blockfall.best'; // the name it is kept under in the browser's storage

// Naming what happened.
export const MINI_SPIN_POINTS = [50, 200, 400, 600, 800]; // extra for a mini spin that cleared 0 to 4 rows
export const CLEAR_NAMES = ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'QUAD']; // what a clear of 0 to 4 rows is called

// Effects. Times are in milliseconds, distances in pixels.
export const FX_TEXT_LIFE = 1200; // how long a call-out stays on screen
export const FX_PIECE_LIFE = 900; // how long a floating piece stays
export const FX_RISE = 48; // how far an effect floats up over its life
export const FX_CAPTION_Y = -10; // just above the top of the well, in the preview's caption strip
export const FX_LINE = 22; // line spacing for projects saved before the caption strip

export const FX_SHARD_LIFE = 700; // how long a shard of a broken chain lasts
export const FX_GRAVITY = 0.0015; // how fast a shard's fall speeds up, in pixels per ms, per ms

// The meters beside the well. Positions are measured from the well's top-left corner,
// so a negative x is in the margin to its left.
export const METER_X = -58;
export const METER_Y = 300;
export const CHAIN_COLORS = ['#f7d06b', '#f2a65a', '#f06c9b', '#ff5a4d']; // a chain heats up through these

// Sounds: a short tone for each kind of moment. freq is the pitch in hertz, ms how long it lasts.
export const SOUNDS = {
  lock: { freq: 160, ms: 45, wave: 'triangle' },
  clear: { freq: 520, ms: 90, wave: 'sine' },
  quad: { freq: 660, ms: 180, wave: 'sine' },
  spin: { freq: 780, ms: 160, wave: 'triangle' },
  perfect: { freq: 990, ms: 320, wave: 'sine' },
  break: { freq: 110, ms: 220, wave: 'sawtooth' },
};
