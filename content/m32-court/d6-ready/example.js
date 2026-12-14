import { table, configure, ready } from './src/lobby.js';

// Change the rules after the guest has agreed.
const players = [{ id: 'a', name: 'Lake' }, { id: 'b', name: 'Hill' }];
const room = table(players, 5);
if (room) {
  ready(room, 'b', true);
  configure(room, 'a', 'Zone');
  ready(room, 'a', true);
  console.log(room.phase, room.players);
}
