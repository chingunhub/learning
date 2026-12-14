// A local, turn-based duel. "Watch" uses your two planners, and every key
// still goes through the same move, hold and finishRound functions as a human.
import { holdPiece } from './engine/game.js';
import { createGrid } from './engine/grid.js';
import { createLab } from './lab.js';
import { CHALLENGER } from './src/challenger.js';
import { createDuel, finishRound } from './src/duel.js';
import { planTurn } from './src/plan.js';
import { move, readTurn } from './src/turn.js';

const lab = createLab();
lab.canvas.tabIndex = 0;
lab.canvas.setAttribute('role', 'application');
lab.canvas.setAttribute('aria-description', 'Arrows move and turn. Z turns left, A turns halfway, C holds and Space drops.');

let seed = 42, width = 3, duel, draft = [], lastMove = '', timer = null;
const history = [];
const winners = { human: 'You win', cpu: 'CPU wins', draw: 'Draw' };
const queue = game => (game.hold ?? '–') + ' / ' + game.queue.slice(0,2).join(' ');

function draw() {
  const { human, cpu, round, limit, winner } = duel;
  const ready = human && cpu;
  const own = timer ? 'Greedy' : 'You';
  const other = width ? 'Forecast' : 'CPU';
  lab.board(0, own + ' · ' + (human?.lines ?? 0), human?.grid ?? createGrid(), human?.over ? null : human?.piece, !!human && !human.over);
  lab.board(1, other + ' · ' + (cpu?.lines ?? 0), cpu?.grid ?? createGrid(), cpu?.over ? null : cpu?.piece, !!cpu && !cpu.over);
  watch.textContent = timer ? 'Take over' : 'Watch bots';
  watch.disabled = !ready || !!winner;
  for (const button of controls) button.disabled = !ready || !!winner || !!timer;
  undo.disabled = !history.length && !draft.length;
  save.disabled = !history.length;
  if (!ready) {
    lab.status('Waiting for two games');
    lab.say('Start in createDuel. Both wells need their own copy of the same seeded bag.', 'prompt');
    return;
  }
  const verdict = winner === 'human' && history.at(-1)?.bot ? 'Left CPU wins' : winners[winner];
  lab.status(`${verdict ?? 'Round ' + (round + 1)} · ${round}/${limit} played · seed ${seed}
Hold / next     ${queue(human)}     ${queue(cpu)}`);
  const tip = winner ? 'Try a different last move with Undo, or replay the same seed.'
    : timer ? 'Greedy is playing the left well. Take over at the next decision.'
    : '← → ↓ move · ↑ Z A turn · C hold · Space commits both wells';
  lab.say(tip + (lastMove ? '\nRight CPU · ' + lastMove : ''), winner ? 'ready' : 'info');
}

function pause() {
  clearInterval(timer);
  timer = null;
}
function reset() {
  pause();
  history.length = 0;
  draft = [];
  duel = createDuel(seed);
  lastMove = '';
  draw();
}
function press(action) {
  const ok = action === 'hold' ? holdPiece(duel.human) : move(duel.human,action);
  if (ok || duel.human.over) draft.push(action);
  return ok;
}
function commit() {
  let right = null;
  const before = duel.round;
  finishRound(duel, view => {
    const plan = planTurn(view,width,CHALLENGER);
    right = plan?.moves?.slice() ?? null;
    return plan;
  });
  if (duel.round === before) {
    pause();
    draw();
    lab.say('The round did not advance. Finish both turns and update the round count in finishRound.', 'prompt');
    return;
  }
  history.push({ left: draft, right, bot: !!timer });
  draft = [];
  lastMove = right?.join(' ') ?? 'no plan';
  if (duel.winner || duel.round >= duel.limit) pause();
  draw();
}
function input(action) {
  if (timer || duel.winner || !duel.human || !duel.cpu) return;
  if (action === 'drop') return commit();
  press(action);
  if (duel.human.over) commit();
  else draw();
}

const controls = [
  ['←', 'left', 'Move left'], ['→', 'right', 'Move right'], ['↓', 'down', 'Lower piece'],
  ['↶', 'ccw', 'Turn counterclockwise'], ['↷', 'cw', 'Turn clockwise'], ['180°', 'half', 'Half turn'],
  ['Hold', 'hold', 'Hold'], ['Drop', 'drop', 'Drop'],
].map(([label, action, name]) => {
  const button = lab.button(label, () => input(action));
  button.setAttribute('aria-label',name);
  button.title = name;
  return button;
});

const watch = lab.button('Watch bots', () => {
  if (timer) pause();
  else timer = setInterval(() => {
    const plan = planTurn(readTurn(duel.human),0);
    if (!plan?.moves?.length || plan.moves.at(-1) !== 'drop'
      || !plan.moves.slice(0,-1).every(press)) {
      pause();
      draw();
      lab.say('The left planner returned no playable route. Undo and try the position yourself.', 'prompt');
      return;
    }
    commit();
  },650);
  draw();
});

// Restore a turn by replaying its inputs from the seed. The hidden bag rewinds too.
const undo = lab.button('Undo', () => {
  pause();
  if (!draft.length) history.pop();
  duel = createDuel(seed);
  for (const turn of history) {
    draft = [];
    turn.left.forEach(press);
    finishRound(duel, () => turn.right ? { moves: turn.right.slice() } : null);
  }
  draft = [];
  lastMove = history.at(-1)?.right?.join(' ') ?? '';
  draw();
});
// Share committed turns only. The lab can replay the two lanes without a copy of either planner.
const symbols = { left: 'L', right: 'R', down: 'D', cw: 'C', ccw: 'Z', half: 'A', hold: 'H', drop: 'X' };
const save = lab.button('Save duel', () => {
  pause();
  draw();
  const keys = actions => actions.map(a => symbols[a]).join('');
  const rounds = history.map(turn => [keys(turn.left) + 'X', keys(turn.right ?? [])]);
  if (rounds.some(pair => pair.some(keys => keys.length > 240 || !keys.endsWith('X')))) {
    lab.say('Each saved turn needs a drop and at most 240 inputs. Undo the last turn to retry.', 'prompt');
    return;
  }
  const text = JSON.stringify({ duel: 1, seed, rounds });
  try {
    const profile = typeof __BLOCKFALL_PROFILE__ === 'string' ? __BLOCKFALL_PROFILE__ : 'main';
    localStorage.setItem('blockfall:duel:v1:' + profile, text);
    lab.say('Saved ' + rounds.length + ' of 12 rounds here. Choose CPU duel in the matching replay lab or copy the tape.', 'ready');
    copyDuel.hidden = false;
    copyDuel.dataset.tape = text;
  } catch {
    showTape(text);
  }
});
function showTape(text) {
  const area = document.createElement('textarea');
  area.readOnly = true;
  area.setAttribute('aria-label', 'Duel recording');
  area.value = text;
  area.addEventListener('blur', () => area.remove(), { once: true });
  document.querySelector('.stage-status').after(area);
  area.select();
  lab.say('Copy this recording. Paste it into Tape file in Replay & Training Lab.', 'info');
}
const copyDuel = lab.button('Copy saved duel', async () => {
  pause();
  draw();
  const text = copyDuel.dataset.tape;
  try {
    await navigator.clipboard.writeText(text);
    lab.say('Copied. In Replay & Training Lab choose Tape file, paste and Load tape.', 'ready');
  } catch {
    showTape(text);
  }
});
copyDuel.hidden = true;
save.title = 'Save the committed turns in this browser for Replay & Training Lab';
lab.button('Replay seed', reset);
lab.button('New seed', () => { seed++; reset(); });
const change = lab.button('CPU · forecast', () => {
  width = width ? 0 : 3;
  change.textContent = 'CPU · ' + (width ? 'forecast' : 'greedy');
  reset();
});
change.title = 'Switch the challenger and restart this seed';
const keys = { ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',ArrowUp:'cw',x:'cw',z:'ccw',a:'half',c:'hold',' ':'drop' };
lab.onKey(event => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (keys[key] && !(event.repeat && ['drop','hold'].includes(keys[key]))) input(keys[key]);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pause(); draw(); }
});
reset();
