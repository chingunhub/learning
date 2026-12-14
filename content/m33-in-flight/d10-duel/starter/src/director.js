import { enter, withdraw } from './queue.js';
import { table, configure, ready } from './lobby.js';
import { round, advance } from './round.js';
import { inbox, accept, supply, confirm } from './inbox.js';

export function director(seed = 1, events = {}) {
  let line = [];
  let serial = 0;
  const rooms = new Set();
  const find = (id) => [...rooms].find((r) => r.players.some((p) => p.id === id));

  function handle(id, command) {
    // TODO: Join or leave, configure the lobby and start one world per pair.
    // TODO: Route live input by the ID supplied by the connection.
  }

  function clock(elapsed) {
    // TODO: For every live room, supply both keys before each step.
    // Confirm their use, notify the observer and end the round once.
  }

  return { handle, clock, find, rooms, waiting: () => line.slice() };
}
