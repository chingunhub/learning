import { collides } from '../engine/collision.js';
import { createPiece } from '../engine/pieces.js';

export function turnOptions(view) {
  if (collides(view.grid, view.piece)) return [];
  const keep = { piece: view.piece, hold: view.hold, next: view.next.slice(), moves: [] };
  const options = [keep];
  if (!view.canHold) return options;

  const fromQueue = view.hold === null;
  const type = fromQueue ? view.next[0] : view.hold;
  if (!type) return options;
  const piece = createPiece(type);
  if (!collides(view.grid, piece)) {
    options.push({
      piece,
      hold: view.piece.type,
      next: fromQueue ? view.next.slice(1) : view.next.slice(),
      moves: ['hold'],
    });
  }
  return options;
}
