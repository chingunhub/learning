import { collides } from './collision.js';

// Your kick table: the spots to try for a turned piece, in order.
// Each entry is [dRow, dCol]. The first one that fits wins.
export const KICKS = [
  [0, 0], // in place
  // TODO: add your own. The brief lists what the table has to manage.
];

// The piece, moved to the first spot in `kicks` where it doesn't collide.
// null if it collides at every one of them.
export function findKick(grid, piece, kicks) {
  // TODO
}
