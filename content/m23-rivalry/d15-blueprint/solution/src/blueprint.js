import { fromBook } from './book.js';
import { roofs } from './roofs.js';
import { createPiece } from '../engine/pieces.js';
import { offers } from './offers.js';
import { bestOf, masterValue } from './master.js';

export function blueprint(view, book = roofs, search) {
  const seen = [view.piece.type, view.hold, ...view.next];
  if (!seen.includes('T')) return null;
  for (const shape of book) {
    const start = fromBook(view, [shape]);
    if (!start) continue;
    const last = start.plan.at(-1);
    // No target spends T. If the preview ran out, the visible T is in hold.
    const next = last.after;
    if (next && next.piece.type !== 'T' && next.hold !== 'T') continue;
    const turn = { grid: last.grid, piece: createPiece('T'), hold: null, next: [], canHold: false };
    const reply = bestOf(
      offers(turn, search).filter((m) => m.spin === 'full' && m.cleared >= 2),
      (m) => masterValue(m),
    );
    if (!reply) continue;
    const finish = next?.piece.type === 'T' ? reply.moves : ['hold', ...reply.moves];
    return {
      ...start.plan[0],
      reason: 'blueprint',
      name: shape.name,
      finish,
      route: [...start.plan.flatMap((m) => m.moves), ...finish],
    };
  }
  return null;
}
