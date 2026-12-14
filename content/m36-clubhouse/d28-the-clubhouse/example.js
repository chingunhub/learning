import { deliveries } from './src/club.js';

// The first receipt gets lost. Try sending the exact same key.
let sent = 0;
const seat = {
  name: 'Ari', scope: 'lobby', cost: () => 0,
  append() { return ++sent; },
};
const packet = {
  scope: 'lobby', key: 'one', body: { type: 'sticker', id: 'gg' },
};
const submit = deliveries();
if (submit) {
  console.log(submit(packet, seat));
  console.log(submit(packet, seat));
  console.log('Posts', sent);
}
