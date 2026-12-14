import { controls, createVaultStage, replayBox, runStatus } from './vault-stage.js';
import { encodeReplay, loadReplay } from './src/codec.js';
import { undo } from './src/history.js';
import { parseRoom } from './src/room.js';
import { createSession, recordBeat, sealLoop } from './src/session.js';
import { openChannels } from './src/signals.js';
import { VAULTS } from './src/vaults.js';

const lab = createVaultStage(),
  level = VAULTS[1],
  room = parseRoom(level.rows),
  field = replayBox();
let session = createSession(room, level),
  note = 'Record a few beats and export them. You can edit the text before loading it.';
function draw() {
  lab.draw(level, room, session.world, {
    open: openChannels(room, session.world),
    tapes: session.tapes,
    track: session.track,
  });
  lab.status(runStatus(level, session));
  lab.say(note);
}
controls(
  lab,
  (key) => {
    if (key === 'rewind') session = sealLoop(session);
    else if (key === 'undo') session = undo(session);
    else session = recordBeat(session, key);
    draw();
  },
  [
    ['Seal echo', 'rewind'],
    ['Undo', 'undo'],
  ],
);
lab.button('Export text', () => {
  field.value = encodeReplay(level.id, session);
  note = field.value ? 'Replay text ready.' : 'Waiting for encodeReplay.';
  draw();
});
lab.button('Try bad input',()=>{
  field.value = JSON.stringify({v:1,level:level.id,tapes:['LLL'],track:'RR?R'});
  note='The shape is fine. One input is unknown. Try Load text, then replace ? with R.';
  draw();
});
lab.button('Load text', () => {
  const restored = loadReplay(level, field.value);
  if (restored) session = restored;
  if (!restored) note = 'Replay refused. Your current run is still here.';
  else if (restored.world.won) note = 'Winning replay loaded at the exit. Undo a beat to keep playing.';
  else note = 'Replay loaded. You can continue from this beat.';
  draw();
});
draw();
