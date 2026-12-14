import { arrivals } from './arrivals.js';
import { turnOptions } from '../cpu/options.js';
import { simulateDrop } from '../cpu/simulate.js';
import { measure } from '../cpu/features.js';
import { isEmptyGrid } from '../engine/grid.js';
import { pieceCells, createPiece } from '../engine/pieces.js';
import { isDifficult } from '../engine/score.js';

export function offers(view, search = arrivals) {
  const out = [];
  for (const branch of turnOptions(view)) {
    for (const choice of search(view.grid, branch.piece)) {
      const drop = simulateDrop(view.grid, choice.piece);
      if (!drop || pieceCells(drop.piece).some((cell) => cell.row < 0)) continue;
      const { grid, piece, cleared } = drop;
      const spin = choice.spin ?? 'none';
      const stats = measure(grid);
      const after =
        branch.next.length === 0
          ? null
          : {
              grid,
              hold: branch.hold,
              canHold: true,
              piece: createPiece(branch.next[0]),
              next: branch.next.slice(1),
            };
      out.push({
        moves: [...branch.moves, ...choice.moves],
        piece,
        grid,
        spin,
        cleared,
        stats,
        after,
        perfect: cleared > 0 && isEmptyGrid(grid),
        difficult: isDifficult(cleared, spin),
      });
    }
  }
  return out;
}
