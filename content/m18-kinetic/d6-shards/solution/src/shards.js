import { pieceCells } from '../engine/pieces.js';
import { badge, launch } from '../launch.js';

export function makeBurst(note) {
  let cells = [];
  if (note.perfect) cells = note.cells;
  else if (note.spin !== 'none')
    cells = pieceCells(note).map((cell) => ({ ...cell, color: note.color }));
  else if (note.broke > 0) cells = badge(note.broke);
  else if (note.rows === 4) cells = note.cells.filter((cell) => cell.col === 0 || cell.col === 9);
  return cells.map(launch);
}

export function sample(fragment, age) {
  const elapsed = age - fragment.delay;
  if (elapsed < 0 || elapsed >= fragment.life) return null;
  const t = elapsed / 1000;
  return {
    x: fragment.x + fragment.vx * t,
    y: fragment.y + fragment.vy * t + 10 * t * t,
    angle: fragment.spin * t,
    alpha: (1 - elapsed / fragment.life) ** 2,
  };
}
