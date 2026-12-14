import { player, receive, settle } from './src/settle.js';

// Defend first. What's left for the next drill to deliver?
const seat = player('lake', 32);
if (seat) {
  receive(seat, 'hill', 3, 0);
  const result = settle(seat, { rows: 4 }, 250, 5);
  console.log(result?.cancelled, result?.outgoing);
}
