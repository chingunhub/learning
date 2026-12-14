// Every choice, prediction and takeover plays the same seeded game through legal inputs.
import { createLab } from './lab.js';
import { dropDistance } from './engine/collision.js';
import { measure } from './src/features.js';
import { rankMoves, WEIGHTS } from './src/rank.js';
import { landingKey, straightDrops } from './src/straight.js';
import { move, playInputs, seededGame } from './src/turn.js';

const lab = createLab();
const history = [];
let seed = 42;
let game, ranked = [], at = 0;
let timer, mode = 'watch', prediction = null, draft = [], pair = [];

function controls(group, show) {
  for (const button of group) button.hidden = !show;
}
function score(pick) {
  return Number.isFinite(pick?.value) ? pick.value.toFixed(2) : '—';
}
function explain(pick) {
  const s = measure(pick.grid);
  return `Lines +${pick.cleared * WEIGHTS.lines}   Height −${(WEIGHTS.height * s.height).toFixed(1)}
Holes −${s.holes * WEIGHTS.holes}   Bumps −${(s.bumpiness * WEIGHTS.bumpiness).toFixed(2)}`;
}
function draw() {
  controls(watch, mode === 'watch');
  controls(quiz, mode === 'predict');
  controls(manual, mode === 'human');
  take.textContent = mode === 'human' ? 'Hand back' : 'Take over';
  take.disabled = game.over;
  ask.textContent = mode === 'predict' ? 'Show ranks' : 'Predict';
  ask.disabled = ranked.length < 2 || mode === 'human';
  undo.disabled = !history.length && !draft.length;
  auto.textContent = timer ? 'Pause' : 'Auto play';
  for (const b of watch) b.disabled = !ranked.length;
  for (const b of manual) b.disabled = game.over;
  const line = `Lock ${history.length} · ${game.lines} lines · next ${game.queue.slice(0,3).join(' ')}`;
  slider(at, mode === 'watch' ? Math.max(0, ranked.length - 1) : 0);
  if (mode === 'predict') {
    const blind = prediction === null;
    pair.forEach((option,i) => lab.board(i, (i ? 'B' : 'A') + (blind ? ' · after' : ' · ' + score(option)), option.grid));
    lab.status(line + '\n' + (blind ? 'Which result would your bot prefer?' : 'A and B scored with your weights'));
    lab.say(blind ? 'Check clears first, then the costs. A clears '+pair[0].cleared+' · B clears '+pair[1].cleared+'.'
      : (prediction === pair[0] && prediction.value >= pair[1].value || prediction === pair[1] && prediction.value >= pair[0].value
        ? 'You read the bot. ' : 'The other board scores higher. ') +
      'Your pick\n' + explain(prediction), blind ? 'info' : 'ready');
    quiz[2].disabled = blind;
    return;
  }
  const mine = mode === 'human';
  const chosen = mine ? ranked[0] : ranked[at];
  lab.board(0, mine ? 'Your piece' : 'In play', game.grid, game.over ? null : game.piece, !game.over);
  lab.board(1, mine ? 'CPU target' : chosen ? 'Rank ' + (at + 1) : 'After lock', chosen?.grid ?? game.grid);
  if (mine) {
    const pose = { ...game.piece, row: game.piece.row + dropDistance(game.grid, game.piece) };
    const match = ranked.findIndex(entry => landingKey(entry.piece) === landingKey(pose));
    lab.status(line + '\n' + (match < 0 ? 'Outside this straight-drop list' : 'Your landing ranks ' + (match+1) + ' of ' + ranked.length));
    lab.say('Use the buttons or arrows. Z and ↑ turn. Space commits. Hand back discards only the unplayed inputs.');
  } else {
    lab.status(line + (chosen ? `\n${score(chosen)} · ${chosen.moves.join(' ')}` : ''));
    if (game.over) lab.say('Top out. Undo a lock and try another landing.', 'prompt');
    else if (!chosen) lab.say('No ranked moves yet. Check rankMoves. You can still take over and play a turn.', 'prompt');
    else lab.say(explain(chosen));
  }
}
function stop() {
  clearInterval(timer);
  timer = null;
}
function refresh() {
  at = 0;
  draft = [];
  ranked = game.over ? [] : rankMoves(game.grid, straightDrops(game.grid, game.piece));
  if (!Array.isArray(ranked)) ranked = [];
  if (!ranked.length) stop();
  if (game.over) mode = 'watch';
  draw();
}

// Replay accepted keys from the original deal. Copying the grid alone would leave the bag in the future.
function replay() {
  game = seededGame(seed);
  for (const commands of history) playInputs(game, commands);
  refresh();
}
function commit(moves) {
  if (!moves) return;
  if (!playInputs(game, moves)) {
    stop();
    mode = 'watch';
    replay();
    lab.say('The game refused that path. The last turn was restored. Check the chosen moves.', 'prompt');
    return;
  }
  history.push([...draft, ...moves]);
  refresh();
}
function enter(modeName) {
  stop();
  mode = modeName;
  if (draft.length) replay();
  if (mode === 'predict') {
    // Choose a genuine alternative. Ties count as a match for the learner.
    const next = ranked.find(entry => entry.value < ranked[0].value - .001) ?? ranked[1];
    pair = Math.random() < .5 ? [ranked[0],next] : [next,ranked[0]];
    if (seed === 1 && history.length === 17) {
      const orders = ranked.map(option => option.moves.join(' '));
      const lesson = [5,4].map(n => ranked[orders.indexOf(['ccw', ...Array(n).fill('right'), 'drop'].join(' '))]);
      if (lesson.every(Boolean)) pair = lesson;
    }
    prediction = null;
  }
  draw();
}
function input(key) {
  if (mode !== 'human' || game.over) return;
  if (key === 'drop') return commit(['drop']);
  if (move(game,key)) draft.push(key);
  draw();
}

const auto = lab.button('Auto play', () => {
  if (timer) stop();
  else if (ranked.length) timer = setInterval(() => commit(ranked[0]?.moves), 520);
  draw();
});
const take = lab.button('Take over', () => enter(mode === 'human' ? 'watch' : 'human'));
const ask = lab.button('Predict', () => enter(mode === 'predict' ? 'watch' : 'predict'));
const undo = lab.button('Undo', () => {
  stop();
  if (!draft.length) history.pop();
  mode = 'watch';
  replay();
});
lab.button('Replay seed 42', () => {
  stop();
  history.length = 0;
  seed = 42;
  mode = 'watch';
  replay();
});
// Seventeen earlier inputs from a real seed. Replaying them preserves the next bag
// even if you have changed the heuristic since the lesson.
lab.button('L puzzle', () => {
  stop();
  seed = 1;
  mode = 'watch';
  history.length = 0;
  for (const line of [
    'left left left left','left','right right','right right','cw','cw left left','cw right right right right',
    'left left left','cw right right right','left left left','cw','cw left left left left','cw right right',
    'left left','cw right right right','cw','cw right right',
  ]) history.push([...line.split(' '),'drop']);
  replay();
  if (ranked.length > 1) enter('predict');
});
const watch = [auto,
  lab.button('Next candidate', () => { stop(); at = (at+1) % ranked.length; draw(); }),
  lab.button('Play best', () => { stop(); commit(ranked[0]?.moves); }),
  lab.button('Play selected', () => { stop(); commit(ranked[at]?.moves); }),
];
const quiz = ['Pick A','Pick B'].map((name,i) => lab.button(name, () => {
  prediction = pair[i];
  draw();
}));
quiz.push(lab.button('Play my pick', () => {
  mode = 'watch';
  commit(prediction.moves);
}));
const manual = [['←','left'],['→','right'],['↓','down'],['↶','ccw'],['↷','cw'],['180°','half'],['Drop','drop']]
  .map(([label,key]) => {
    const button = lab.button(label, () => input(key));
    button.setAttribute('aria-label', key);
    return button;
  });
const slider = lab.slider('Candidate', i => {stop();at=i;draw();});
const keys = { ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',ArrowUp:'cw',z:'ccw',x:'cw',a:'half',' ':'drop' };
lab.onKey(e => {
  const key = keys[e.key.toLowerCase()] ?? keys[e.key];
  if (key && !(key === 'drop' && e.repeat)) input(key);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {stop();draw();}
});
replay();
