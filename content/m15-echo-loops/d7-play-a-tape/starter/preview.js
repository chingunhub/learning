import { createVaultStage } from './vault-stage.js';
import { replay } from './src/replay.js';
import { parseRoom } from './src/room.js';
import { openChannels } from './src/signals.js';
import { VAULTS } from './src/vaults.js';

const lab = createVaultStage();
const demos = [
  { level: VAULTS[1], tapes: ['LLL'], track: 'RRRRRR' },
  { level: VAULTS[2], tapes: ['U.RRRR'], track: 'DRRRRRRRRR' },
].map(demo=>({...demo,room:parseRoom(demo.level.rows)}));
const sync = lab.timeline(value=>{beat=value;draw();});
let demo = 0,
  beat = 0;
function draw() {
  const { level, room, tapes, track } = demos[demo];
  sync(beat,track.length);
  const world = replay(room, tapes, track.slice(0, beat));
  lab.draw(level, room, world, { open: openChannels(room, world), tapes, track });
  lab.status(
    'Cursor ' +
      beat +
      '/' +
      track.length +
      ' · World beat ' +
      world.tick +
      (world.won ? ' · Exit reached' : ''),
  );
}
lab.button('Previous beat', () => {
  beat = Math.max(0, beat - 1);
  draw();
});
lab.button('Next beat', () => {
  beat = Math.min(demos[demo].track.length, beat + 1);
  draw();
});
lab.button('Change tape', () => {
  demo = 1 - demo;
  beat = 0;
  draw();
});
lab.say('Follow the white cursor. The echo stays on its plate after its last recorded input.');
draw();
