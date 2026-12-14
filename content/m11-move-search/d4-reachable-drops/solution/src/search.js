import { collides } from '../engine/collision.js';
import { landingKey } from './straight.js';
import { afterInput, STEPS } from './turn.js';

function poseKey(piece) {
  return [piece.row, piece.col, piece.rotation].join(',');
}

function routeTo(node) {
  const reversed = [];
  while (node.parent) {
    reversed.push(node.input);
    node = node.parent;
  }
  const moves = reversed.reverse();
  // A hard drop covers the final uninterrupted run down the same column.
  while (moves.at(-1) === 'down') moves.pop();
  return [...moves, 'drop'];
}

export function reachableDrops(grid, start) {
  if (start.row < -4 || collides(grid, start)) return [];
  const queue = [{ piece: start, parent: null, input: null }];
  const visited = new Set([poseKey(start)]);
  const emitted = new Set();
  const choices = [];
  for (let head = 0; head < queue.length; head++) {
    const node = queue[head];
    const below = afterInput(grid, node.piece, 'down');
    if (!below) {
      const key = landingKey(node.piece);
      if (!emitted.has(key)) {
        emitted.add(key);
        choices.push({ piece: node.piece, moves: routeTo(node) });
      }
    }
    for (const input of STEPS) {
      const next = input === 'down' ? below : afterInput(grid, node.piece, input);
      if (!next || next.row < -4) continue;
      const key = poseKey(next);
      if (visited.has(key)) continue;
      visited.add(key);
      queue.push({ piece: next, parent: node, input });
    }
  }
  return choices;
}
