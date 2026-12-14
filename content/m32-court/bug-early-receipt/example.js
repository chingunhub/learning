import { inbox, accept, confirm } from './src/inbox.js';

const box = inbox(7);
const seat = { commandQueue: ['left'] };
accept(box, { kind: 'input', round: 7, seq: 1, key: 'x' });
confirm(box, seat);
const early = [box.last, box.ack, box.queued.length];
seat.commandQueue = [];
confirm(box, seat);
console.log([early, box.ack, box.queued.length]);
