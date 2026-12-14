import { receiver } from './src/feedback.js';

// Two overlapping batches in a live match, then a rematch.
const play = receiver();
if (play) {
  play(3, [{ id: 1 }, { id: 2 }], console.log);
  play(3, [{ id: 2 }, { id: 3 }], console.log);
  play(4, [{ id: 1 }], console.log);
}
