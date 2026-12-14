import { activate, emptyZone } from './charge.js';
import { prepare } from './rehearse.js';
import { createPiece } from '../engine/pieces.js';
import { COLORS } from '../engine/config.js';

// These are starting positions, like the beginnings of a chess puzzle.
// A preset bank is only used for rehearsal. Normal games start at zero.
export const depths = { 'Lift the floor': 6, 'Reach 20': 16, 'Reach 25': 23, 'Reach 26': 24 };

export function stageZone(seat, name, ms = 0) {
  const game = seat.game;
  const n = depths[name] ?? 0;
  if (!n) {
    const charge =
      name === 'One short' ? 5 : name === 'One quarter' ? 6 : name === 'Full charge' ? 24 : 0;
    seat.zone = emptyZone(charge);
    if (name === 'One short') prepare(game, 'Single');
    if (name === 'One quarter') prepare(game, 'Four');
    if (name === 'Full charge') prepare(game, 'T triple');
    return;
  }
  const colors = Object.values(COLORS);
  const ice = Array.from({ length: n }, (_, r) =>
    Array.from({ length: 10 }, (_, c) => colors[(r + Math.floor(c / 2)) % 7]),
  );
  seat.zone = { ...activate(emptyZone(24), ms), bank: ice, power: Math.floor(n * 0.75) };
  game.grid = game.grid.slice(0, Math.min(20, 26 - n));
  // The two highest starts are only two or three rows high. The square can
  // spawn in the two central holes. No movement through a solid row required.
  if (n >= 23) {
    game.piece = createPiece('O');
    for (const row of game.grid.slice(-2))
      for (let x = 0; x < 10; x++) {
        if (x !== 4 && x !== 5) row[x] = colors[x % 7];
      }
  } else prepare(game, 'Four');
}
