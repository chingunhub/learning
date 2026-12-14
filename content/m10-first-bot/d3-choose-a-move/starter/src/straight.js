import { collides, dropDistance } from '../engine/collision.js';
import { pieceCells } from '../engine/pieces.js';
import { afterInput } from './turn.js';

// Two different rotations may cover exactly the same four squares.
export function landingKey(piece) {
  return pieceCells(piece)
    .map(({ row, col }) => row + ',' + col)
    .join('/');
}

// Turn at the starting row, slide along that row, then hard-drop.
export function straightDrops(grid, start) {
  if (collides(grid, start)) return [];
  const choices = [];
  const seen = new Set();
  function record(pose, moves) {
    const piece = { ...pose, row: pose.row + dropDistance(grid, pose) };
    const key = landingKey(piece);
    if (seen.has(key)) return;
    seen.add(key);
    choices.push({ piece, moves: [...moves, 'drop'] });
  }
  for (const turn of [null, 'cw', 'half', 'ccw']) {
    const turned = turn ? afterInput(grid, start, turn) : start;
    if (!turned) continue;
    const initial = turn ? [turn] : [];
    record(turned, initial);
    for (const direction of ['left', 'right']) {
      let pose = turned;
      const moves = [...initial];
      while ((pose = afterInput(grid, pose, direction))) {
        moves.push(direction);
        record(pose, moves);
      }
    }
  }
  return choices;
}
