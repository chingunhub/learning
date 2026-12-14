import { meter } from './src/latency.js';

// Reply twice to exactly the same ping.
const clock = meter();
if (clock) {
  const question = clock.ping(600);
  const reply = { kind: 'pong', id: question?.id };
  console.log(clock.reply(reply, 675));
  console.log(clock.reply(reply, 780));
}
