const DELTAS = { U: [0, -1], R: [1, 0], D: [0, 1], L: [-1, 0] };

export function destination(room, cell, command, open = []) {
  if (typeof command !== 'string' || !Object.hasOwn(DELTAS, command)) return cell;
  const [dx, dy] = DELTAS[command];
  const x = (cell % room.width) + dx;
  const y = Math.floor(cell / room.width) + dy;
  if (x < 0 || y < 0 || x >= room.width || y >= room.height) return cell;
  const next = y * room.width + x;
  const tile = room.tiles[next];
  if (tile === '#') return cell;
  if ((tile === 'A' || tile === 'B') && !open.includes(tile.toLowerCase())) return cell;
  return next;
}
