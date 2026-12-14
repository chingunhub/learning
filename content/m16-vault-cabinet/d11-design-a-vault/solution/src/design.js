import { makeWorld, stepWorld } from './world.js';

function stateKey(world) {
  const crates = [...world.crates].sort((a, b) => a - b);
  return [world.actors[0], ...crates].join(',');
}

export function soloDistance(room, limit) {
  const start = makeWorld(room);
  const queue = [start];
  const seen = new Set([stateKey(start)]);
  for (let head = 0; head < queue.length; head++) {
    const world = queue[head];
    if (world.won) return world.tick;
    if (world.tick >= limit) continue;
    for (const key of ['U', 'R', 'D', 'L']) {
      const next = stepWorld(room, world, [key]);
      const id = stateKey(next);
      if (seen.has(id)) continue;
      seen.add(id);
      queue.push(next);
    }
  }
  return null;
}
