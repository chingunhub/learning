// The page behind the live preview. Supplied and read-only.
// It makes the canvas, calls your functions, and lets you click cells.
import { createStage } from '@blockfall/stage';
import { CELL, COLORS, COLS, ROWS } from './src/config.js';
import * as gridFile from './src/grid.js';
import * as render from './src/render.js';

const stage = createStage({ width: COLS * CELL, height: ROWS * CELL });
const { ctx } = stage;
const grid = gridFile.createGrid();

const isGrid =
  Array.isArray(grid) && grid.length === ROWS && grid.every((row) => Array.isArray(row) && row.length === COLS);

if (!isGrid) {
  stage.say(
    grid === undefined
      ? 'createGrid() returned nothing yet.\nWrite it in src/grid.js and the well appears here.'
      : `createGrid() should return ${ROWS} rows of ${COLS} cells.`,
  );
} else {
  // A few cells, so there is something to see. Each entry is [row, col, piece letter].
  const demo = [
    [19, 0, 'I'], [19, 1, 'I'], [19, 2, 'I'], [19, 3, 'I'],
    [18, 0, 'J'], [18, 1, 'J'], [18, 2, 'J'], [17, 0, 'J'],
    [19, 4, 'O'], [19, 5, 'O'], [18, 4, 'O'], [18, 5, 'O'],
    [19, 6, 'S'], [19, 7, 'S'], [18, 7, 'S'], [18, 8, 'S'],
    [17, 5, 'T'], [17, 6, 'T'], [17, 7, 'T'], [16, 6, 'T'],
  ];
  for (const [row, col, letter] of demo) grid[row][col] = COLORS[letter];

  const paint = () => {
    render.drawGrid(ctx, grid);
    // Has anything been painted? Look at one pixel in the corner.
    const painted = ctx.getImageData(2, 2, 1, 1).data[3] > 0;
    stage.say(painted ? '' : 'drawGrid() has not painted anything yet.\nStart with the background.');
  };

  const cellAt = (event) => {
    const { x, y } = stage.point(event);
    const col = Math.floor(x / CELL);
    const row = Math.floor(y / CELL);
    return row >= 0 && row < ROWS && col >= 0 && col < COLS ? { row, col } : null;
  };

  let next = 0;
  const letters = Object.keys(COLORS);
  stage.canvas.addEventListener('click', (event) => {
    const cell = cellAt(event);
    if (!cell) return;
    const filled = grid[cell.row][cell.col] !== null;
    grid[cell.row][cell.col] = filled ? null : COLORS[letters[next++ % letters.length]];
    paint(); // the canvas forgets, so paint again from the data
  });
  stage.canvas.addEventListener('mousemove', (event) => {
    const cell = cellAt(event);
    stage.status(cell ? `grid[${cell.row}][${cell.col}] = ${JSON.stringify(grid[cell.row][cell.col])}` : '');
  });

  stage.status('Click a cell to fill or empty it.');
  paint();
}
