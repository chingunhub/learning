import { roster } from './src/roster.js';
import { queue } from './src/queue.js';

// Ask twice before the first reply arrives.
const seat = roster([{ id: 'red', face: 'speed' }], 14).seats[0];
const work = queue();
if (work) {
  work.ask(seat);
  work.ask(seat);
  const job = work.next();
  console.log(job?.ticket, work.next());
}
