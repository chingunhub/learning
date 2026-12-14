import { uplink } from './src/uplink.js';

// Both commands arrived. Only one has reached the game.
const client = uplink(7);
if (client) {
  client.press('ArrowLeft');
  client.press('x');
  client.update({ round: 7, last: 2, ack: 1 });
  console.log(client.pending());
}
