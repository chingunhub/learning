import { inbox, accept, supply, confirm } from './src/inbox.js';

// The same envelope arrives twice. When is the action acknowledged?
const box = inbox(2);
const seat = { commandQueue: [] };
const cmd = { kind: 'input', round: 2, seq: 1, key: 'x' };
if (box) {
  console.log(accept(box, cmd), accept(box, cmd));
  console.log(supply(box, seat), box.last, box.ack);
  confirm(box, seat);
  console.log(box.last, box.ack);
}
