import { controls, createVaultStage } from './vault-stage.js';
import { parseRoom } from './src/room.js';
import { openChannels } from './src/signals.js';
import { VAULTS } from './src/vaults.js';
import { makeWorld, stepWorld } from './src/world.js';

const lab = createVaultStage(),
  level = VAULTS[1],
  room = parseRoom(level.rows);
let world, echoKey, door;
function draw() {
  const open = openChannels(room, world);
  lab.draw(level, room, world, { open, caption:door===undefined?'Door power is sampled before anyone moves':('A used '+door+'   →   Next beat '+(open.includes('a')?'open':'closed')) });
  lab.status(
    'Beat ' +
      world.tick +
      ' · Echo input ' +
      echoKey +
      ' · A ' +
      (open.includes('a') ? 'open' : 'closed') +
      (world.won ? ' · Exit reached' : ''),
  );
}
function reset() {
  door=undefined;
  echoKey = 'L';
  world = makeWorld(room, 1);
  world = { ...world, actors: [room.tiles.indexOf('a') + 1, room.spawn] };
  draw();
}
controls(lab, (key) => {
  door=openChannels(room, world).includes('a')?'open':'closed';
  world = stepWorld(room, world, [echoKey, key]);
  draw();
});
for (const [label, key] of [
  ['Echo left', 'L'],
  ['Echo right', 'R'],
  ['Echo waits', '.'],
])
  lab.button(label, () => {
    echoKey = key;
    draw();
  });
lab.button('Reset beat', reset);
lab.say('Press → twice. The echo reaches a on beat one. The live runner can enter A on beat two.');
reset();
