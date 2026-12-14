import { COLORS } from '../engine/config.js';
import { GARBAGE } from '../rivals/counter.js';
import { createPiece } from '../engine/pieces.js';
import { rotateRight } from '../engine/rotate.js';

const colors = { ...COLORS, '#': GARBAGE, '.': null };
const letters = new Map(Object.entries(colors).map(([key, value]) => [value, key]));

export function pack(grid) {
  return grid.map((row) => row.map((c) => letters.get(c)).join(''));
}

export function unpack(lines) {
  return lines.map((line) => [...line].map((c) => colors[c]));
}

export function pose(data) {
  if (!data) return null;
  const piece = createPiece(data.type);
  for (let i = 0; i < data.rotation; i++) piece.shape = rotateRight(piece.shape);
  return { ...piece, col: data.col, row: data.row, rotation: data.rotation };
}

export function picture(seat) {
  const { game, zone } = seat;
  const p = game.piece;
  const piece = p ? { type: p.type, row: p.row, col: p.col, rotation: p.rotation } : null;
  return {
    grid: pack(game.grid),
    piece,
    hold: game.hold,
    canHold: game.canHold,
    next: game.queue.slice(0, 6),
    over: game.over,
    placed: seat.placed,
    score: game.score,
    lines: game.lines,
    combo: game.combo,
    chain: game.backToBack,
    pending: seat.pending.map(({ lines, at }) => ({ lines, at })),
    stats: { ...seat.stats },
    zone: {
      charge: zone.charge,
      quarters: zone.quarters,
      until: zone.until,
      bank: pack(zone.bank),
      power: zone.power,
      bonus: zone.bonus,
    },
  };
}
