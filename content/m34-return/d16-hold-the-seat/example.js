import { forfeit } from './src/grace.js';

// Compare one expired seat with two in the same update.
const players = [{ id: 'a', name: 'Lake' }, { id: 'b', name: 'Hill' }];
const room = { players, phase: 'live', world: { match: {} } };
forfeit(room, ['b']);
console.log(room.phase, room.world.match.outcome);
