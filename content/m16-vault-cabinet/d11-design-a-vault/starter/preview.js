import { controls, createVaultStage, replayBox, runStatus } from './vault-stage.js';
import { undo } from './src/history.js';
import { inspectPuzzle } from './src/inspection.js';
import { replay } from './src/replay.js';
import { parseRoom } from './src/room.js';
import { createSession, recordBeat, sealLoop } from './src/session.js';
import { openChannels } from './src/signals.js';
import { workshop, witness } from './src/workshop.js';

const lab = createVaultStage();
const result = inspectPuzzle(workshop, witness);
const room = parseRoom(workshop?.rows);
const validTapes =
  Array.isArray(witness?.tapes) &&
  witness.tapes.length <= 2 &&
  witness.tapes.every((t) => typeof t === 'string');
const tapes = validTapes ? witness.tapes : [],
  track = typeof witness?.track === 'string' ? witness.track : '';
const fits = room && room.width <= 12 && room.height <= 8;
const canTry =
  fits &&
  room.crates.length <= 1 &&
  Number.isInteger(workshop.limit) &&
  workshop.limit >= 1 &&
  workshop.limit <= 12 &&
  [1, 2].includes(workshop.slots);
let cursor = 0,
  playing = false,
  trial;
const output = replayBox();
output.setAttribute('aria-label', 'Winning witness for src/workshop.js');
output.readOnly = true;
const toggle = lab.button('Try the room', () => {
  playing = !playing;
  if (playing && !trial) trial = createSession(room, workshop);
  draw();
});
toggle.disabled = !canTry;
const advance = lab.button('Next witness beat', () => {
  cursor = Math.min(12, track.length, cursor + 1);
  draw();
});
const rewind = lab.button('Rewind witness', () => {
  cursor = 0;
  draw();
});
const buttons = controls(
  lab,
  (action) => {
    if (action === 'restart') trial = createSession(room, workshop);
    else if (action === 'rewind') trial = sealLoop(trial);
    else if (action === 'undo') trial = undo(trial);
    else trial = recordBeat(trial, action);
    draw();
  },
  [
    ['Seal echo', 'rewind'],
    ['Undo', 'undo'],
    ['Restart', 'restart'],
  ],
  () => playing,
);

const sync = lab.timeline(value=>{cursor=value;draw();});
function draw() {
  sync(cursor,!playing && fits && validTapes ? Math.min(track.length,12) : 0);
  toggle.textContent = playing ? 'Inspect witness' : 'Try the room';
  for (const button of buttons) button.hidden = !playing;
  advance.hidden = rewind.hidden = playing;
  advance.disabled = !fits || cursor >= Math.min(12, track.length);
  rewind.disabled = cursor === 0;
  output.hidden = true;
  if (playing) {
    lab.draw(workshop, room, trial.world, {
      open: openChannels(room, trial.world),
      tapes: trial.tapes,
      track: trial.track,
    });
    lab.status(runStatus(workshop, trial));
    if (trial.world.won && trial.tapes.length > 0) {
      output.value =
        'export const witness = ' + JSON.stringify({ tapes: trial.tapes, track: trial.track }) + ';';
      output.hidden = false;
      lab.say('Copy this winning recording into src/workshop.js to keep it as your witness.');
    } else if (trial.world.won) {
      lab.say('You found a solo escape. Trace these moves and close the shortcut in your blueprint.');
    } else {
      lab.say('Try your layout. Seal an echo and reach the exit to get a witness you can copy.');
    }
    return;
  }
  if (fits) {
    const view = replay(room, tapes, track.slice(0, cursor));
    const display = { ...workshop, limit: Math.min(12, Math.max(1, Number(workshop.limit) || 1)) };
    lab.draw(display, room, view, { open: openChannels(room, view), tapes, track });
    lab.status('Witness beat ' + cursor + '/' + track.length + (view.won ? ' · Exit reached' : ''));
  } else {
    lab.blueprint({ name: 'Workshop', rows: ['Check the blueprint'] });
    lab.status('Waiting for a valid room');
  }
  lab.say(result.reason);
}
draw();
