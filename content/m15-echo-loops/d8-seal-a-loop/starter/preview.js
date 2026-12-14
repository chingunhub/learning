import { createVaultStage, controls, runStatus } from './vault-stage.js';
import { parseRoom } from './src/room.js';
import { createSession, recordBeat, sealLoop } from './src/session.js';
import { openChannels } from './src/signals.js';
import { VAULTS } from './src/vaults.js';

const lab = createVaultStage();
let index = 1,
  level,
  session;
function draw() {
  lab.draw(level, session.room, session.world, {
    open: openChannels(session.room, session.world),
    tapes: session.tapes,
    track: session.track,
  });
  lab.status(runStatus(level, session));
  const tip=index===1&&session.tapes.length===0?'Record three left moves. Seal the tape with Z.':level.cue;
  lab.say(tip+'  R restarts this room.');
}
function reset() {
  level = VAULTS[index];
  session = createSession(parseRoom(level.rows), level);
  draw();
}
controls(
  lab,
  (key) => {
    if (key === 'restart') return reset();
    session = key === 'rewind' ? sealLoop(session) : recordBeat(session, key);
    draw();
  },
  [
    ['Seal echo', 'rewind'],
    ['Restart', 'restart'],
  ],
);
lab.button('Change room', () => {
  index = index === 1 ? 2 : 1;
  reset();
});
reset();
