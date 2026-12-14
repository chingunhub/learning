import { update } from '../engine/game.js';
import { collides } from '../engine/collision.js';
import { rescue } from '../studio/headroom.js';
import { power } from './power.js';

function checkSpawn(game) {
  game.over = collides(game.grid, game.piece);
  if (game.over) rescue(game);
  if (!game.over && game.entryTimer !== null) update(game, 0);
}

export function freeze(zone, game, note) {
  if (!zone.quarters || !note?.rows) return zone;

  const rows = new Map();
  for (const cell of note.cells) {
    if (!rows.has(cell.row)) rows.set(cell.row, Array(10));
    rows.get(cell.row)[cell.col] = cell.color;
  }
  const added = [...rows.keys()].sort((a, b) => a - b).map((row) => rows.get(row));
  const bank = [...added, ...zone.bank];
  // clearRows already put an empty row on top for each row it took out.
  const height = Math.min(20, 26 - bank.length);
  game.grid = game.grid.slice(game.grid.length - height);
  checkSpawn(game);

  const extra = Number(zone.quarters === 4) + Number(bank.length >= 8);
  const bonus = 100 * note.rows + extra * note.points;
  game.score += bonus;
  return { ...zone, bank, power: zone.power + power(note).total, bonus: zone.bonus + bonus };
}

export function thaw(game, fresh = false) {
  const lifted = 20 - game.grid.length;
  const sky = Array.from({ length: lifted }, () => Array(10).fill(null));
  game.grid = [...sky, ...game.grid];
  game.piece = { ...game.piece, row: fresh ? 0 : game.piece.row + lifted };
  if (fresh) checkSpawn(game);
}
