import { createLab } from './lab.js';
import { measure } from './src/features.js';
import { scene, SCENES } from './src/scenarios.js';

const lab = createLab();
let grid, previous;
let selected = { row: 19, col: 0 };
lab.canvas.tabIndex = 0;
lab.canvas.setAttribute('role', 'application');
document.querySelector('.stage-status').setAttribute('aria-live', 'polite');
function toggleCell() {
  const { row, col } = selected;
  grid[row][col] = grid[row][col] === null ? '#657895' : null;
}
function draw() {
  const stats = measure(grid);
  const old = previous;
  previous = { height: stats.height, holes: stats.holes, bumpiness: stats.bumpiness };
  const show = key => {
    const d = old ? stats[key] - old[key] : 0;
    return stats[key] + (d ? ' (' + (d>0?'+':'') + d + ')' : '');
  };
  lab.board(0, 'Your well', grid);
  lab.board(1, 'Roof and holes', grid);
  lab.profile(grid, stats.heights);
  const { row, col } = selected;
  const cell = 'Row ' + row + ', column ' + col + ' is ' + (grid[row][col] === null ? 'empty' : 'filled');
  lab.outlineCell(0, row, col);
  if (!stats.height && grid.some(line => line.some(Boolean))) lab.say('There are blocks, but the total height is zero. Begin in measure.', 'prompt');
  else lab.say('Click a cell on the left or use arrows and Enter. Green marks the roof, orange marks holes. Brackets show the change.');
  lab.canvas.setAttribute(
    'aria-label',
    'Edit the left well. ' + cell + '. Use arrows to choose a cell and Enter to toggle it.',
  );
  lab.status(
    'Total height ' +
      show('height') +
      '   Holes ' +
      show('holes') +
      '   Bumpiness ' +
      show('bumpiness') +
      '\n' +
      cell,
  );
}
SCENES.forEach(({ name }, i) =>
  lab.button(name, () => {
    previous = null;
    grid = scene(i).grid;
    draw();
  }),
);
lab.canvas.addEventListener('click', (event) => {
  const cell = lab.cellAt(0, event);
  if (!cell) return;
  selected = cell;
  toggleCell();
  draw();
});
lab.canvas.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.altKey || event.metaKey) return;
  const { row, col } = selected;
  switch (event.key) {
    case 'ArrowUp':
      selected.row = Math.max(0, row - 1);
      break;
    case 'ArrowDown':
      selected.row = Math.min(grid.length - 1, row + 1);
      break;
    case 'ArrowLeft':
      selected.col = Math.max(0, col - 1);
      break;
    case 'ArrowRight':
      selected.col = Math.min(grid[row].length - 1, col + 1);
      break;
    case 'Enter':
    case ' ':
      if (!event.repeat) toggleCell();
      break;
    default:
      return;
  }
  event.preventDefault();
  draw();
});
grid = scene(0).grid;
draw();
