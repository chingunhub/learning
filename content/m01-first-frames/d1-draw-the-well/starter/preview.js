// Your paint always goes on ctx. The guide lives on transparent glass above it.
// Switch views to try each function even if the others are still unfinished.
import { createStage } from '@blockfall/stage';
import { CELL, COLORS, COLS, ROWS } from './src/config.js';
import * as gridFile from './src/grid.js';
import * as render from './src/render.js';

const width = COLS * CELL;
const height = ROWS * CELL;
const stage = createStage({ width, height, readPixels: true });
const { canvas, ctx } = stage;
const guide = stage.overlay();
const grid = gridFile.createGrid();

const complete = Array.isArray(grid) && grid.length === ROWS &&
  Array.from(grid).every(row => Array.isArray(row) && row.length === COLS);
const distinct = complete && new Set(grid).size === ROWS;
const empty = complete && grid.every(row => Array.from(row).every(cell => cell === null));
const issue = !complete ? (grid === undefined
  ? 'createGrid() returned nothing yet. Start in src/grid.js. Tap the guide to explore a cell.'
  : 'Check the shape of your grid. It needs 20 rows of 10 cells each.')
  : !distinct ? 'Some rows share an array. Try changing one cell. Which rows change together?'
  : !empty ? 'A cell in the new grid was already filled or missing. Empty cells should contain null.' : '';

let row = 7, col = 3, colour = 0;
const palette = Object.values(COLORS);
const demo = ['......T...', 'J....TTT..', 'JJJ.OO.SS.', 'IIIIOOSS..'];
if (complete) {
  demo.forEach((line, r) => [...line].forEach((letter, c) => {
    if (letter !== '.') grid[ROWS - demo.length + r][c] = COLORS[letter];
  }));
}

function map() {
  guide.clearRect(0, 0, width, height);
  if (mode === 2) return;
  // Show where the x and y axes meet, without covering the learner's paint.
  const x = col * CELL, y = row * CELL;
  guide.save();
  guide.font = '600 21px monospace';
  guide.textAlign = 'center';
  guide.textBaseline = 'middle';
  guide.strokeStyle = '#536b8c66';
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      guide.strokeRect(c * CELL + .5, r * CELL + .5, CELL - 1, CELL - 1);
      if (mode === 0 && (r === row || c === col)) {
        guide.fillStyle = r === row ? '#4adbd329' : '#bc98ff33';
        guide.fillRect(c * CELL, r * CELL, CELL, CELL);
      }
    }
  }
  if (mode === 0) {
    guide.fillStyle = '#60e3d6';
    guide.fillRect(x + 2, y + 2, CELL - 4, CELL - 4);
    for (let c = 0; c < COLS; c++) {
      guide.fillStyle = c === col ? '#d2bcff' : '#91a9c8';
      guide.fillText(c, (c + .5) * CELL, row === 0 ? height - CELL / 2 : CELL / 2);
    }
    for (let r = 0; r < ROWS; r++) {
      if (r === (row === 0 ? ROWS - 1 : 0)) continue;
      guide.fillStyle = r === row ? '#76fff0' : '#91a9c8';
      guide.fillText(r, col === 0 ? width - CELL / 2 : CELL / 2, (r + .5) * CELL);
    }
  }
  guide.strokeStyle = '#f6fbff';
  guide.lineWidth = 2;
  guide.strokeRect(x + 1, y + 1, CELL - 2, CELL - 2);
  guide.restore();
}

function pixels() {
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  for (let i = 3; i < data.length; i += 4) if (data[i]) return true;
  return false;
}

function paint(layer) {
  ctx.clearRect(0, 0, width, height);
  if (layer === 1) render.drawCell(ctx, col, row, palette[colour]);
  if (layer === 2 && complete) render.drawGrid(ctx, grid);
}
function readout() {
  const address = `grid[${row}][${col}]`;
  stage.status(mode === 2 && complete
    ? `${address} = ${JSON.stringify(grid[row][col])}\nClick to fill or empty a cell`
    : `${address}   ·   col ${col}, row ${row}\nx = ${col * CELL} px   y = ${row * CELL} px   ·   before gap`);
}

const buttons = ['Guide', 'Your cell', 'Your well'].map((label, i) =>
  stage.button(label, () => { mode = i; show(); }));
function show() {
  buttons.forEach((button, i) => button.setAttribute('aria-pressed', i === mode));
  paint(mode);
  map();
  readout();
  if (issue) stage.say(issue);
  else if (mode === 0) stage.say('20 separate rows are ready. Choose Your cell to try drawCell.', 'ready');
  else if (mode === 1) {
    if (pixels()) stage.say('The outline marks the target. Click another cell to test your paint. Next, write drawGrid.', 'info');
    else stage.say('The white outline is the target. Your drawCell has not painted a pixel yet.');
  } else stage.say(pixels() ? '' : 'Your drawGrid has not painted a pixel yet. Try filling the background.');
}

// Start at the furthest working step. A completely clear canvas is different from a dark one.
let mode = 0;
if (complete) {
  paint(2);
  mode = pixels() ? 2 : 1;
}
canvas.style.cursor = 'crosshair';
canvas.tabIndex = 0;
canvas.setAttribute('aria-label', 'Well. Use arrow keys to select a cell and Space to change it.');
function select(r, c, change) {
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
  row = r;
  col = c;
  if (change && mode === 2 && complete) {
    grid[row][col] = grid[row][col] !== null ? null : palette[colour++ % palette.length];
    colour %= palette.length;
    show();
  } else if (mode === 1) {
    if (change) colour = (colour + 1) % palette.length;
    paint(1);
  }
  map();
  readout();
}
function point(event, change) {
  const { x, y } = stage.point(event);
  select(Math.floor(y / CELL), Math.floor(x / CELL), change);
}
canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') point(e, false); });
canvas.addEventListener('click', e => point(e, true));
stage.onKey(({ key }) => {
  if (key === 'ArrowDown') select(row + 1, col);
  if (key === 'ArrowUp') select(row - 1, col);
  if (key === 'ArrowLeft') select(row, col - 1);
  if (key === 'ArrowRight') select(row, col + 1);
  if (key === ' ') select(row, col, true);
});
show();
