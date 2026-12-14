import { controls, createVaultStage, runStatus } from './vault-stage.js';
import { isCabinetKey, mergeBests, readCabinet, saveRecording } from './cabinet-store.js';
import { act, createCampaign, visit } from './src/campaign.js';
import { loadReplay } from './src/codec.js';
import { seek } from './src/history.js';
import { inspectPuzzle } from './src/inspection.js';
import { openChannels } from './src/signals.js';
import { VAULTS } from './src/vaults.js';
import { witness, workshop } from './src/workshop.js';

const lab = createVaultStage();
const inspection = inspectPuzzle(workshop, witness);
const levels = inspection.ok ? [...VAULTS, workshop] : VAULTS;
let game = createCampaign(levels);
let viewing = null,
  cursor = 0,
  storageNote = '';
const menu = document.createElement('select');
menu.setAttribute('aria-label', 'Choose a vault');
for (const level of levels) menu.add(new Option(level.name, level.id));
document.querySelector('.stage-bar').prepend(menu);
menu.onchange = () => enter(menu.selectedIndex);
function enter(index) {
  game = visit(game, index);
  viewing = null;
  draw();
}
function refreshBests() {
  try {
    const level = levels[game.index];
    const best = mergeBests(readCabinet(localStorage, levels), game.best);
    if (viewing && best[level.id]?.text !== game.best[level.id]?.text) {
      viewing = loadReplay(level, best[level.id].text);
      cursor = Math.min(cursor, viewing.track.length);
    }
    game = { ...game, best };
  } catch {
    storageNote = ' Best recordings are available for this session.';
  }
}
async function persist(level, record) {
  try {
    await saveRecording(localStorage, level, record);
    refreshBests();
  } catch {
    storageNote = ' Best recordings are available for this session.';
  }
  draw();
}
function play(key) {
  if (viewing) {
    if (key === 'L') cursor = Math.max(0, cursor - 1);
    if (key === 'R') cursor = Math.min(viewing.track.length, cursor + 1);
    draw();
    return;
  }
  const level = levels[game.index];
  const before = game.best[level.id];
  game = act(game, key);
  const current = game.best[level.id];
  if (current && current.text !== before?.text) void persist(level, current);
  draw();
}
const liveButtons = controls(lab, play, [
  ['Seal echo', 'rewind'],
  ['Undo', 'undo'],
  ['Restart', 'restart'],
]);
const next = lab.button('Next room', () => enter(game.index + 1));
const watch = lab.button('Watch best', () => {
  if (viewing) viewing = null;
  else viewing = loadReplay(levels[game.index], game.best[levels[game.index].id]?.text);
  cursor = 0;
  draw();
});
const back = lab.button('Previous beat', () => {
  cursor = Math.max(0, cursor - 1);
  draw();
});
const forward = lab.button('Next beat', () => {
  if (viewing) cursor = Math.min(viewing.track.length, cursor + 1);
  draw();
});
const sync = lab.timeline(value=>{cursor=value;draw();});
function draw() {
  sync(cursor,viewing?.track.length??0);
  const level = levels[game.index],
    session = viewing || game.session;
  const world = viewing ? seek(session, cursor) : session.world;
  const best = game.best[level.id];
  for (let i = 0; i < levels.length; i++)
    menu.options[i].disabled = levels.slice(0, i).some((l) => !game.best[l.id]);
  menu.selectedIndex = game.index;
  menu.disabled = Boolean(viewing);
  for (const button of liveButtons) button.hidden = Boolean(viewing) || (button.textContent==='Seal echo' && !level.slots);
  next.hidden = Boolean(viewing);
  next.disabled =
    Boolean(viewing) || game.index === levels.length - 1 || menu.options[game.index + 1].disabled;
  watch.disabled = !best;
  watch.textContent = viewing ? 'Return to game' : 'Watch best';
  back.hidden = forward.hidden = !viewing;
  back.disabled = cursor === 0;
  forward.disabled = !viewing || cursor >= viewing.track.length;
  lab.draw(level, session.room, world, {
    open: openChannels(session.room, world),
    tapes: session.tapes,
    track: session.track,
  });
  const echoCount = best?.echoes === 1 ? ' echo' : ' echoes';
  const score = best ? ' · Best ' + best.echoes + echoCount + ' / ' + best.beats + ' beats' : '';
  lab.status(
    viewing
      ? 'Best replay · Beat ' + cursor + '/' + viewing.track.length + score
      : runStatus(level, session) + score,
  );
  const complete = levels.every((l) => game.best[l.id]);
  const cue = level.cue || 'Reach the green exit with the live runner.';
  lab.say(
    (viewing
      ? 'Play the tape or scrub to a beat. Return to game to continue your run.'
      : game.session.world.won
        ? complete
          ? 'Campaign complete. Every room has a winning replay in your cabinet.'
          : 'Room cleared. The next vault is open.'
        : cue) +
      (inspection.ok ? '' : ' Workshop needs a valid witness.') +
      storageNote,
  );
}
window.addEventListener('storage', (event) => {
  if (isCabinetKey(event.key)) {
    refreshBests();
    draw();
  }
});
refreshBests();
draw();
