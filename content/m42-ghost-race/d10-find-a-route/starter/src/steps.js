// Supplied adapters. Explore exactly the same moves as the runner.
// Every successful input returns a fresh pose and leaves the well untouched.
import { createPiece, pieceCells } from '../engine/pieces.js';
import { collides, dropDistance, spinKind } from '../engine/collision.js';
import { isEmptyGrid } from '../engine/grid.js';
import { move } from '../cpu/turn.js';
import { landingKey } from '../cpu/straight.js';
import { simulateDrop } from '../cpu/simulate.js';
import { MOTION } from './rules.js';

export const INPUTS = ['L', 'R', 'C', 'Z', 'A', 'S', 'D'];

export function spawn(grid, type) {
  const piece = createPiece(type);
  if (collides(grid, piece)) return null;
  return { piece, turned: false, kicked: false, path: '' };
}

export function step(grid, node, key) {
  const trial = { grid, piece: node.piece, lockTimer: 0, lockResets: 0 };
  if (key === 'S') {
    const distance = dropDistance(grid, trial.piece);
    if (!distance) return null;
    trial.piece = { ...trial.piece, row: trial.piece.row + distance };
  } else if (!move(trial, MOTION[key])) return null;
  if (trial.piece.row < -4) return null;
  return {
    piece: trial.piece,
    turned: !!trial.lastTurn,
    kicked: !!trial.lastKicked,
    path: node.path + key,
  };
}

export function landing(grid, node) {
  const { piece, turned, kicked } = node;
  if (!collides(grid, { ...piece, row: piece.row + 1 })) return null;
  if (pieceCells(piece).some((cell) => cell.row < 0)) return null;
  const spin = spinKind(grid, piece, turned, kicked);
  const { grid: after, cleared } = simulateDrop(grid, piece);
  const note = { type: piece.type, spin, rows: cleared, perfect: cleared > 0 && isEmptyGrid(after) };
  // X also covers the final straight descent. A turn at rest stays in the string.
  const path = node.path.replace(/[DS]+$/, '') + 'X';
  return { id: landingKey(piece) + ':' + spin, path, note, after };
}
