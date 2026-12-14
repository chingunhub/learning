import { controls, createVaultStage } from './vault-stage.js';
import { parseRoom } from './src/room.js';
import { VAULTS } from './src/vaults.js';
import { destination } from './src/walk.js';

const levels = [VAULTS[1], { name: 'Open floor', rows: ['@..E', '....'] }];
const lab = createVaultStage();
let level = levels[0],
  room = parseRoom(level.rows);
let cell = room.spawn,
  powered = false;
function draw() {
  lab.draw(level, room, { actors: [cell], crates: [] }, { open: powered ? ['a'] : [] });
  lab.status(
    'Cell ' +
      cell +
      (level === levels[0] ? ' · Door A ' + (powered ? 'open' : 'closed') : '') +
      (cell === room.exit ? ' · Exit reached' : ''),
  );
}
controls(lab, (command) => {
  cell = destination(room, cell, command, powered ? ['a'] : []);
  draw();
});
const toggle = lab.button('Toggle A', () => {
  powered = !powered;
  draw();
});
function reset(next = level) {
  level = next;
  room = parseRoom(level.rows);
  cell = room.spawn;
  powered = false;
  toggle.hidden = level !== levels[0];
  lab.say(
    level === levels[0]
      ? 'Try moving right into A. Give the door power and try the same step again.'
      : 'The open floor has four columns and two rows. Try Left at spawn, then Down twice.',
  );
  draw();
}
lab.button('Reset room', () => reset());
lab.button('Change room', () => reset(level === levels[0] ? levels[1] : levels[0]));
reset();
