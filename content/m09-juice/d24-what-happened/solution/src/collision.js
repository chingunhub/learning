import { COLS } from './config.js';
import { pieceCells } from './pieces.js';

// Is this piece somewhere it can't be? True when any one of its cells is past a
// wall, below the floor, or on a cell of the well that is already filled.
export function collides(grid, piece) {
  for (const { row, col } of pieceCells(piece)) {
    // The walls and the floor first, so the grid is only ever read inside the well.
    if (col < 0 || col >= COLS || row >= grid.length) return true;
    // Above the top is open sky: nothing to hit, and no row of the grid to read.
    if (row < 0) continue;
    if (grid[row][col] !== null) return true;
  }
  return false;
}

// How many rows this piece could fall from where it is before something stops it.
export function dropDistance(grid, piece) {
  let distance = 0;
  // Would one row more still be fine? Ask about a copy, never the piece itself.
  while (!collides(grid, { ...piece, row: piece.row + distance + 1 })) {
    distance += 1;
  }
  return distance;
}

// Is the piece wedged in: unable to move left, right or up from where it is?
export function isWedged(grid, piece) {
  return (
    collides(grid, { ...piece, col: piece.col - 1 }) &&
    collides(grid, { ...piece, col: piece.col + 1 }) &&
    collides(grid, { ...piece, row: piece.row - 1 })
  );
}

// How did this piece, about to lock, get where it is? 'full' for a spin, 'mini' for a lesser one,
// 'none' for anything else. `lastTurn` is whether the last thing that moved it was a turn, and
// `kicked` is whether that turn had to be kicked to fit.
export function spinKind(grid, piece, lastTurn, kicked) {
  if (!lastTurn) return 'none';
  // Snug: it can't slide either way. A piece with room beside it was not spun into anything.
  const left = collides(grid, { ...piece, col: piece.col - 1 });
  const right = collides(grid, { ...piece, col: piece.col + 1 });
  if (!left || !right) return 'none';
  // Sealed in from above as well: the only way in was the turn.
  if (collides(grid, { ...piece, row: piece.row - 1 })) return 'full';
  // Open above. It only counts, as a mini, if the turn was kicked into the gap.
  return kicked ? 'mini' : 'none';
}
