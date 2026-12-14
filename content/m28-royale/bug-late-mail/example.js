import { current } from './src/jobs.js';

const seat = { id: 'east', version: 8, game: { over: false } };
const job = { id: seat.id, version: seat.version, ticket: 12 };
const reply = { ...job, pick: { moves: ['drop'] } };
const before = current(seat, job, reply);
seat.version++;
const after = current(seat, job, reply);
console.log([before, after]);
