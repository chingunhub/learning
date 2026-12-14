import { INPUTS, spawn, step, landing } from './steps.js';

export function poseKey(node) {
  const { row, col, rotation } = node.piece;
  return [row, col, rotation, node.turned, node.kicked].join(',');
}

export function routes(grid, type) {
  const first = spawn(grid, type);
  if (!first) return [];
  const queue = [first];
  const seen = new Set([poseKey(first)]);
  const answers = new Map();
  for (let head = 0; head < queue.length; head++) {
    const node = queue[head];
    const choice = landing(grid, node);
    if (choice && !answers.has(choice.id)) answers.set(choice.id, choice);
    for (const key of INPUTS) {
      const next = step(grid, node, key);
      if (!next || seen.has(poseKey(next))) continue;
      seen.add(poseKey(next));
      queue.push(next);
    }
  }
  return [...answers.values()];
}
