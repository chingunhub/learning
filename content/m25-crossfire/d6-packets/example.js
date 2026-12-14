import { cancel, collect } from './src/packets.js';

// Cancel three lines. Is anything due at 600 ms?
const queue = [
  { at: 400, lines: 2, gap: 2 },
  { at: 800, lines: 5, gap: 8 },
];
const cut = cancel(queue, 3);
if (cut) {
  console.log(cut);
  console.log(collect(cut.pending, 600));
}
