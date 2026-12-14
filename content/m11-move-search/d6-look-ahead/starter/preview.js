import { createLab } from './lab.js';
import { createPiece } from './engine/pieces.js';
import { planTurn } from './src/plan.js';
import { rankMoves } from './src/rank.js';
import { scene } from './src/scenarios.js';
import { straightDrops } from './src/straight.js';
import { playInputs, readTurn, seededGame } from './src/turn.js';

const lab = createLab();
let run = 0;
let seed = 32,
  puzzle = true,
  game,
  baseline,
  pick,
  width = 3,
  showReplies = false;

function replyTo(root) {
  if (!root?.nextType) return null;
  return rankMoves(root.grid, straightDrops(root.grid, createPiece(root.nextType)))[0];
}

function draw() {
  run++;
  measure.disabled = false;
  const view = readTurn(game);
  baseline = game.over ? null : planTurn(view, 0);
  pick = game.over ? null : planTurn(view, width);
  replies.disabled = !baseline && !pick;
  measure.disabled = best.disabled = !pick;
  greedy.disabled = !baseline;
  replies.textContent = showReplies ? 'Show roots' : 'Show replies';
  lab.board(0, 'Greedy choice', baseline?.grid ?? view.grid, showReplies ? replyTo(baseline)?.piece : null);
  lab.board(1, 'Two-piece choice', pick?.grid ?? view.grid, showReplies ? replyTo(pick)?.piece : null);
  lab.status(
    'Seed ' + seed + '   Width ' + width + '   Next ' + view.next.join(' ') + '   Lines ' + game.lines,
  );
  lab.say(
    pick
      ? 'Now ' +
          pick.value.toFixed(2) +
          ' · Forecast ' +
          pick.forecast.toFixed(2) +
          ' · Total ' +
          pick.total.toFixed(2) +
          ' · ' +
          pick.moves.join(' ') +
          (showReplies
            ? '\nReply overlays show the best straight landing before its rows clear. An absent overlay means no known reply.'
            : '')
      : 'Waiting for a playable plan. Can width 0 return a single legal move?',
  );
}
function reset() {
  game = seededGame(seed);
  if (puzzle) {
    game.grid = scene(0).grid;
    game.canHold = false;
  }
  draw();
}
function commit(plan) {
  if (!plan) return;
  const accepted = playInputs(game, plan.moves);
  draw();
  if (!accepted)
    lab.say('The engine refused this plan. Check the path, then reset the puzzle or choose a new seed.');
}
const best = lab.button('Play forecast', () => commit(pick));
const greedy = lab.button('Play greedy', () => commit(baseline));
const replies = lab.button('Show replies', () => {
  showReplies = !showReplies;
  draw();
});
lab.button('Width 1 / 3 / 6', () => {
  width = width === 1 ? 3 : width === 3 ? 6 : 1;
  draw();
});
lab.button('L + I puzzle', () => {
  seed = 32;
  puzzle = true;
  reset();
});
lab.button('Next seed', () => {
  seed++;
  puzzle = false;
  reset();
});
// Time only the learner's planner. Give the browser a frame between samples.
const measure = lab.button('Time search', async () => {
  const id = ++run;
  const results = [];
  measure.disabled = true;
  for (const width of [0,1,3,6,12]) {
    const samples = [];
    let chosen;
    for (let i = 0; i <= 5; i++) {
      if (id !== run) return;
      lab.say(`Width ${width} · ${i ? 'sample '+i+'/5' : 'warming up'}`);
      await new Promise(resolve => requestAnimationFrame(resolve));
      if (id !== run) return;
      const view = readTurn(game);
      const start = performance.now();
      chosen = planTurn(view, width);
      if (i) samples.push(performance.now() - start);
    }
    const ms = samples.sort((a,b) => a-b)[2];
    const verdict = chosen ? chosen.moves.join(',') === baseline?.moves.join(',') ? 'same move' : 'new move' : 'no move';
    results.push(`${width || 'Greedy'} · ${ms.toFixed(2)} ms · ${verdict}`);
  }
  lab.say('Median of 5 · compared with greedy\n' + results.join('\n'), 'ready');
  measure.disabled = false;
});
reset();
