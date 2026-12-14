import { controls, createVaultStage } from './vault-stage.js';
import { propose } from './src/intent.js';
import { parseRoom } from './src/room.js';
import { openChannels } from './src/signals.js';
import { VAULTS } from './src/vaults.js';

const lab = createVaultStage();
let level, room, state;
function load(i) {
  level = VAULTS[i];
  room = parseRoom(level.rows);
  state = { actors: [room.spawn], crates: room.crates.slice() };
  draw();
}
function draw() {
  const open = openChannels(room, state);
  lab.draw(level, room, state, { open });
  lab.status(
    'Open channels ' + (open.join(', ') || 'none') + (state.actors[0] === room.exit ? ' · Exit reached' : ''),
  );
  lab.say(
    level.id === 'receiving'
      ? 'Push the crate onto a, then walk through A to the exit.'
      : 'The lab supplies a weight for each a. Press the weight buttons and inspect the door.',
  );
}
controls(lab, (key) => {
  const intent = propose(room, state, 0, key, openChannels(room, state));
  state = {
    actors: [intent.to],
    crates: state.crates.map((c) => (intent.push?.from === c ? intent.push.to : c)),
  };
  draw();
});
lab.button('Receiving', () => load(0));
lab.button('Twin plates', () => load(4));
for (const side of [0, 1])
  lab.button(side ? 'Right weight' : 'Left weight', () => {
    if (level.id !== 'twin-locks') load(4);
    const cell = side ? room.tiles.lastIndexOf('a') : room.tiles.indexOf('a');
    if (!state.actors.includes(cell))
      state.crates = state.crates.includes(cell)
        ? state.crates.filter((c) => c !== cell)
        : [...state.crates, cell];
    draw();
  });
load(0);
