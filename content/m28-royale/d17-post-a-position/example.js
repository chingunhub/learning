import { current } from './src/jobs.js';

// A response is valid until the seat changes version.
const seat = { id: 'east', version: 3, game: { over: false } };
const job = { id: 'east', version: 3, ticket: 7 };
const reply = { ...job, pick: { moves: ['drop'] } };
console.log(current(seat, job, reply));
seat.version++;
console.log(current(seat, job, reply));
