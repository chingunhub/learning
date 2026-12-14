import { arena, steer } from './src/royale.js';

// Move one human controller from a seat back to the audience.
const teams = [
  { id: 'red', face: 'speed' },
  { id: 'blue', face: 'master' },
];
const match = arena(teams, 42);
if (match) {
  steer(match, 1);
  console.log(match.driver, match.seats.map(s => s.human));
  steer(match, -1);
  console.log(match.driver, match.seats.map(s => s.human));
}
