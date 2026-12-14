import { controls, createVaultStage } from './vault-stage.js';
import { branchAt, seek, undo } from './src/history.js';
import { parseRoom } from './src/room.js';
import { createSession, recordBeat, sealLoop } from './src/session.js';
import { openChannels } from './src/signals.js';
import { VAULTS } from './src/vaults.js';

const lab = createVaultStage();
const examples = [
  { level: VAULTS[1], tape: 'LLL', track: 'RRRRR' },
  { level: VAULTS[3], tape: 'LLL', track: 'RR' },
];
let example = 0,
  level,
  room,
  session,
  cursor;
const sync = lab.timeline(value=>{cursor=value;draw();});
function draw() {
  sync(cursor,session.track.length);
  const view = seek(session, cursor);
  lab.draw(level, room, view, { open: openChannels(room, view), tapes: session.tapes, track: session.track });
  lab.status(
    'Viewing beat ' +
      cursor +
      '/' +
      session.track.length +
      ' · Live tape ' +
      (session.track || 'empty') +
      ' · Sealed ' +
      session.tapes.length +
      ' · Crates ' +
      (view.crates.join(', ') || 'none') +
      (view.won ? ' · Exit reached' : ''),
  );
}
function load() {
  const demo = examples[example];
  level = demo.level;
  room = parseRoom(level.rows);
  session = createSession(room, level);
  for (const key of demo.tape) session = recordBeat(session, key);
  session = sealLoop(session);
  for (const key of demo.track) session = recordBeat(session, key);
  cursor = session.track.length;
  lab.say(
    example === 0
      ? 'Scrub to inspect the saved tape. Keep prefix makes that beat the new end. Change room to scrub an echo moving a crate.'
      : 'Compare the crate at beats zero and two. Undo twice to empty the live tape. One more Undo reopens the three-beat push.',
  );
  draw();
}
lab.button('Earlier', () => {
  cursor = Math.max(0, cursor - 1);
  draw();
});
lab.button('Later', () => {
  cursor = Math.min(session.track.length, cursor + 1);
  draw();
});
lab.button('Keep prefix', () => {
  session = branchAt(session, cursor);
  cursor = session.track.length;
  draw();
});
controls(
  lab,
  (key) => {
    if (key === 'undo') session = undo(session);
    else if (key === 'rewind') session = sealLoop(session);
    else session = recordBeat(session, key);
    cursor = session.track.length;
    draw();
  },
  [
    ['Undo', 'undo'],
    ['Seal echo', 'rewind'],
  ],
);
lab.button('Load example', load);
lab.button('Change room', () => {
  example = 1 - example;
  load();
});
load();
