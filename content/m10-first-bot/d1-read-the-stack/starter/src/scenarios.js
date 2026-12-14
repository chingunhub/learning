import { createGrid } from '../engine/grid.js';
import { createPiece } from '../engine/pieces.js';

// The strings show the bottom of the well, top row first. All rows above them are empty.
export function boardFrom(rows) {
  const grid = createGrid();
  rows.forEach((line, i) => {
    const row = grid.length - rows.length + i;
    grid[row] = [...line].map((cell) => (cell === '.' ? null : '#657895'));
  });
  return grid;
}

export const SCENES = [
  { name: 'Steps', type: 'T', rows: ['#.........', '##........', '#.##....##'] },
  { name: 'Double', type: 'O', rows: ['####..####', '####..####'] },
  { name: 'Ledge', type: 'O', rows: ['###.......', '..........', '..........', '.....#####'] },
];

export function scene(index) {
  const { rows, type } = SCENES[index];
  return { grid: boardFrom(rows), piece: createPiece(type) };
}
