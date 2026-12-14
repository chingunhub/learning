import { straightDrops } from '../cpu/straight.js';
import { pieceCells } from '../engine/pieces.js';
import { offers } from './offers.js';
import { layouts } from './layouts.js';

export function missing(grid, rows) {
  const top = grid.length - 4;
  if (top < 0 || grid.slice(0, top).some((line) => line.some((c) => c !== null))) return null;
  const counts = new Map();
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 10; x++) {
      const type = rows[y][x];
      const filled = grid[y + top][x] !== null;
      if (type === '.') {
        if (filled) return null;
      } else counts.set(type, (counts.get(type) ?? 0) + Number(filled));
    }
  }
  const left = [];
  for (const [type, n] of counts) {
    if (n === 0) left.push(type);
    else if (n !== 4) return null;
  }
  return left;
}

export function fromBook(view, book = layouts) {
  for (const layout of book) {
    const left = missing(view.grid, layout.rows);
    if (!left?.length || left.length > 1 + view.next.length) continue;
    const search = (grid, piece) => {
      if (!left.includes(piece.type)) return [];
      return straightDrops(grid, piece).filter((choice) =>
        pieceCells(choice.piece).every(
          (c) => layout.rows[c.row - (grid.length - 4)]?.[c.col] === piece.type,
        ),
      );
    };
    function build(state, n) {
      if (n === 0) return [];
      if (!state) return null;
      for (const move of offers(state, search)) {
        const tail = build(move.after, n - 1);
        if (tail) return [move, ...tail];
      }
      return null;
    }
    const plan = build(view, left.length);
    if (plan) return { name: layout.name, plan };
  }
  return null;
}
