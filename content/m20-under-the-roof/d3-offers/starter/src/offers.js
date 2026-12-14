import { arrivals } from './arrivals.js';
import { turnOptions } from '../cpu/options.js';
import { simulateDrop } from '../cpu/simulate.js';
import { measure } from '../cpu/features.js';
import { isEmptyGrid } from '../engine/grid.js';
import { pieceCells, createPiece } from '../engine/pieces.js';
import { isDifficult } from '../engine/score.js';

export function offers(view, search = arrivals) {
  // TODO: inspect every legal starting piece and simulate each landing.
  return [];
}
