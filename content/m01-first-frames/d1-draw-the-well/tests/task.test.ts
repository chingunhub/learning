import { expect } from 'expect';
import { fakeContext } from '@blockfall/kit';
import { BACKGROUND, CELL, COLS, EMPTY, GAP, ROWS } from '../src/config.js';
import * as gridFile from '../src/grid.js';
import * as render from '../src/render.js';

const RED = '#ff0000';
const centre = (col, row) => [col * CELL + CELL / 2, row * CELL + CELL / 2];
const at = (ctx, [x, y]) => ctx.colorAt(x, y);
const emptyGrid = () => Array.from({ length: ROWS }, () => new Array(COLS).fill(null));

test('createGrid returns 20 rows', () => {
  const grid = gridFile.createGrid();
  expect(Array.isArray(grid)).toBe(true);
  expect(grid.length).toBe(ROWS);
}, { hint: 'Does createGrid end with a return? The outer array has one item per row.' });

test('every row has 10 cells, all null', () => {
  const grid = gridFile.createGrid();
  expect(Array.isArray(grid)).toBe(true);
  for (const row of grid) {
    expect(Array.isArray(row)).toBe(true);
    expect(row.length).toBe(COLS);
    expect(row.every((cell) => cell === null)).toBe(true);
  }
}, { hint: 'Each row is an array of COLS cells. An empty cell is null, not undefined or 0.' });

test('each row is its own array', () => {
  const grid = gridFile.createGrid();
  expect(Array.isArray(grid)).toBe(true);
  grid[0][3] = RED;
  expect(grid[1][3]).toBe(null);
  expect(grid[19][3]).toBe(null);
  expect(new Set(grid).size).toBe(ROWS);
}, { hint: 'Filling one cell changed other rows. How many times does the line that makes a row run?' });

test('createGrid makes a new grid on every call', () => {
  const first = gridFile.createGrid();
  expect(Array.isArray(first)).toBe(true);
  first[5][5] = RED;
  expect(gridFile.createGrid()[5][5]).toBe(null);
}, { hint: 'Build the grid inside the function, so each call starts from nothing.' });

test('drawCell fills the cell with the given colour', () => {
  const ctx = fakeContext();
  render.drawCell(ctx, 0, 0, RED);
  expect(at(ctx, centre(0, 0))).toBe(RED);
  expect(ctx.colorAt(GAP + 0.5, GAP + 0.5)).toBe(RED);
  expect(ctx.colorAt(CELL - GAP - 0.5, CELL - GAP - 0.5)).toBe(RED);
}, { hint: 'Set ctx.fillStyle to the colour, then fillRect the square. It should reach from GAP pixels inside one edge to GAP pixels inside the opposite edge.' });

test('drawCell puts col across and row down', () => {
  const ctx = fakeContext();
  render.drawCell(ctx, 7, 2, RED);
  expect(at(ctx, centre(7, 2))).toBe(RED);
  expect(at(ctx, centre(2, 7))).toBe(null);
}, { hint: 'drawCell(ctx, 7, 2, …) is column 7, row 2: far to the right, near the top. Which one becomes x?' });

test('drawCell leaves a gap on all four sides', () => {
  const ctx = fakeContext();
  render.drawCell(ctx, 3, 5, RED);
  const left = 3 * CELL;
  const top = 5 * CELL;
  const mid = CELL / 2;
  expect(at(ctx, centre(3, 5))).toBe(RED);
  expect(ctx.colorAt(left + GAP / 2, top + mid)).toBe(null); // left edge
  expect(ctx.colorAt(left + CELL - GAP / 2, top + mid)).toBe(null); // right edge
  expect(ctx.colorAt(left + mid, top + GAP / 2)).toBe(null); // top edge
  expect(ctx.colorAt(left + mid, top + CELL - GAP / 2)).toBe(null); // bottom edge
}, { hint: 'The square starts GAP pixels in. How much smaller than CELL must it be so the far side has a gap too?' });

test('drawCell paints only its own cell', () => {
  const ctx = fakeContext();
  render.drawCell(ctx, 3, 5, RED);
  expect(at(ctx, centre(3, 5))).toBe(RED);
  for (const [col, row] of [[2, 5], [4, 5], [3, 4], [3, 6]]) expect(at(ctx, centre(col, row))).toBe(null);
}, { hint: 'One fillRect, one cell wide and one cell tall.' });

test('drawGrid fills the canvas with BACKGROUND, which shows in the gaps', () => {
  const ctx = fakeContext();
  render.drawGrid(ctx, emptyGrid());
  expect(ctx.colorAt(0.2, 0.2)).toBe(BACKGROUND);
  expect(ctx.colorAt(COLS * CELL - 0.2, ROWS * CELL - 0.2)).toBe(BACKGROUND);
  expect(ctx.colorAt(4 * CELL, 7 * CELL + CELL / 2)).toBe(BACKGROUND); // the line between two cells
}, { hint: 'Before any cell: one fillRect over the whole canvas, COLS * CELL wide and ROWS * CELL tall, in BACKGROUND.' });

test('drawGrid paints every empty cell in EMPTY', () => {
  const ctx = fakeContext();
  render.drawGrid(ctx, emptyGrid());
  for (let row = 0; row < ROWS; row++)
    for (let col = 0; col < COLS; col++) expect(at(ctx, centre(col, row))).toBe(EMPTY);
}, { hint: 'Visit every row and every column. A cell holding null is still painted, in EMPTY, after the background.' });

test('drawGrid paints filled cells in the colour they hold', () => {
  const ctx = fakeContext();
  const grid = emptyGrid();
  grid[19][0] = '#f2a65a';
  grid[0][9] = '#5aa9e6';
  grid[7][4] = '#7bd389';
  render.drawGrid(ctx, grid);
  expect(at(ctx, centre(0, 19))).toBe('#f2a65a');
  expect(at(ctx, centre(9, 0))).toBe('#5aa9e6');
  expect(at(ctx, centre(4, 7))).toBe('#7bd389');
  expect(at(ctx, centre(5, 7))).toBe(EMPTY);
}, { hint: 'The colour is the value in the grid: grid[row][col]. Check which of the two drawCell takes first.' });

test('drawing again shows the grid as it is now', () => {
  const ctx = fakeContext();
  const grid = emptyGrid();
  grid[10][2] = RED;
  render.drawGrid(ctx, grid);
  grid[10][2] = null;
  grid[10][3] = RED;
  render.drawGrid(ctx, grid);
  expect(at(ctx, centre(2, 10))).toBe(EMPTY);
  expect(at(ctx, centre(3, 10))).toBe(RED);
}, { hint: 'The canvas keeps old paint. Every call has to repaint the background and every cell.' });

test('drawGrid only reads the grid', () => {
  const grid = emptyGrid();
  grid[19][5] = RED;
  const before = JSON.stringify(grid);
  const ctx = fakeContext();
  render.drawGrid(ctx, grid);
  expect(JSON.stringify(grid)).toBe(before);
  expect(at(ctx, centre(5, 19))).toBe(RED);
}, { hint: 'Drawing must not change the data. Look for an = where you meant to read.' });
