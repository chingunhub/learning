// The page behind the live preview. Supplied and read-only.
// It joins your loop, your update and your drawing into a running game.
import { createStage } from '@blockfall/stage';
import { CELL, COLS, ROWS } from './src/config.js';
import { createGame, update } from './src/game.js';
import * as laterGame from './src/game.js';
import { startLoop } from './src/loop.js';
import { createPiece } from './src/pieces.js';
import { drawGrid, drawPiece } from './src/render.js';

const stage = createStage({ width: COLS * CELL, height: ROWS * CELL });
const { ctx } = stage;
const game = createGame();
stage.observe(() => game);
if (laterGame.startGame) laterGame.startGame(game); // only matters if you come back to this drill after step 17: start the game
const TYPES = ['T', 'I', 'S', 'O', 'Z', 'L', 'J'];
let spawned = 0;
let frames = 0;

function draw() {
  drawGrid(ctx, game.grid);
  drawPiece(ctx, game.piece);
}

function bar(value, max) {
  const filled = Math.max(0, Math.min(12, Math.round((value / max) * 12)));
  return '█'.repeat(filled) + '░'.repeat(12 - filled);
}

// One picture straight away, so the well isn't blank while you write the loop.
draw();

startLoop((dt) => {
  frames += 1;
  const rowBefore = game.piece.row;
  update(game, dt);
  // A note below may have been shown too early (a hidden tab runs slowly). Take it back once it's untrue.
  if (frames === 2 || game.piece.row !== rowBefore) stage.say('');

  // Nothing stops the piece at the floor yet (that's the next drill),
  // so when it has fallen out of the well, start another one at the top.
  if (game.piece.row >= ROWS) game.piece = createPiece(TYPES[++spawned % TYPES.length]);

  draw();
  stage.status(
    `dt ${dt.toFixed(1).padStart(5)} ms   row ${String(game.piece.row).padStart(2)}\n` +
      `dropTimer ${bar(game.dropTimer, game.dropInterval)} ${Math.round(game.dropTimer)} / ${game.dropInterval}`,
  );
});

const speeds = [
  ['Slow', 1000],
  ['Normal', 500],
  ['Fast', 100],
];
const buttons = speeds.map(([label, interval]) =>
  stage.button(label, () => {
    game.dropInterval = interval;
    for (const b of buttons) b.classList.toggle('on', b.textContent === label);
  }),
);
buttons[1].classList.add('on');

// Friendly notes while the two functions are still being written.
if (!window.blockfallClock) setTimeout(() => {
  if (frames === 0) stage.say('startLoop() has not called the frame function yet.\nWrite it in src/loop.js.');
  else if (frames === 1) stage.say('The loop ran one frame and stopped.\nDoes each frame ask for the next one?');
}, 600);
if (!window.blockfallClock) setTimeout(() => {
  if (frames > 1 && game.piece.row === 0 && spawned === 0 && game.dropInterval <= 1000)
    stage.say('The loop is running, and the piece has not moved.\nupdate() in src/game.js is next.');
}, 2600);
