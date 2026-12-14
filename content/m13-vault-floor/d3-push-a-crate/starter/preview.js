import { createVaultStage, controls } from './vault-stage.js';
import { propose } from './src/intent.js';
import { parseRoom } from './src/room.js';
import { VAULTS } from './src/vaults.js';

const lab = createVaultStage(),
  level = VAULTS[0],
  room = parseRoom(level.rows);
let state, note;
function reset() {
  state = { actors: [room.spawn], crates: room.crates.slice() };
  note = 'Try pushing to the right.';
  draw();
}
function draw() {
  lab.draw(level, room, state);
  lab.status(note);
}
controls(lab, (key) => {
  const plan = propose(room, state, 0, key);
  state = {
    actors: [plan.to],
    crates: state.crates.map((cell) => (plan.push?.from === cell ? plan.push.to : cell)),
  };
  note = plan.push
    ? 'Crate ' + plan.push.from + ' → ' + plan.push.to
    : plan.from === plan.to
      ? 'Stayed on cell ' + plan.from
      : 'Walked to cell ' + plan.to;
  draw();
});
lab.button('Reset room', reset);
lab.say('Push the brass crate onto a. The next drill will wire that plate to the door.');
reset();
