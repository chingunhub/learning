import { createVaultStage } from './vault-stage.js';
import { VAULTS } from './src/vaults.js';
import { parseRoom } from './src/room.js';

const lab = createVaultStage();
let index = 0;
function draw() {
  const level = VAULTS[index];
  const room = parseRoom(level.rows);
  if (room) lab.draw(level, room, { actors: [room.spawn], crates: room.crates });
  else lab.blueprint(level);
  lab.status(
    room
      ? room.width +
          ' × ' +
          room.height +
          ' · Spawn ' +
          room.spawn +
          ' · Exit ' +
          room.exit +
          ' · Crates ' +
          room.crates.length
      : 'Blueprint loaded · waiting for parseRoom',
  );
  lab.say(
    'The amber runner starts at @. The green chevrons mark E. Switch blueprints to check your cell numbers.',
  );
}
lab.button('Next blueprint', () => {
  index = (index + 1) % VAULTS.length;
  draw();
});
draw();
