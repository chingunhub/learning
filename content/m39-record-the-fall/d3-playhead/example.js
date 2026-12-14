import { player } from './src/player.js';

const seek = player({
  start: { seed: 42, puzzle: null },
  frames: 6,
  events: [
    { frame: 2, key: 'L' },
    { frame: 5, key: 'X' },
  ],
});
for (const frame of [5, 1, 4, 6]) {
  const world = seek(frame);
  console.log(frame, world.game.piece.col, world.locks);
}
