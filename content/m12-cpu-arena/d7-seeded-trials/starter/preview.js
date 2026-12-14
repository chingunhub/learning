import { createLab } from './lab.js';
import { rankMoves } from './src/rank.js';
import { straightDrops } from './src/straight.js';
import { readTurn, seededGame } from './src/turn.js';
import { runTrial } from './src/trial.js';

const lab = createLab();
let seed = 42,
  limit = 1,
  greedy = true,
  failure = 'none';
function draw() {
  let last = readTurn(seededGame(seed)),
    chosen;
  let calls = 0;
  const report = runTrial(seed, limit, (view) => {
    calls++;
    last = view;
    if (calls === 3 && failure !== 'none') {
      chosen = null;
      return failure === 'invalid' ? {moves:['left']} : null;
    }
    const ranked = rankMoves(view.grid, straightDrops(view.grid, view.piece));
    chosen = greedy ? ranked[0] : ranked.find((p) => p.moves.length === 1);
    return chosen;
  });
  slider(limit,24);
  lab.board(0, 'Last decision', last.grid, last.piece, true);
  lab.board(1, 'Chosen outcome', chosen?.grid ?? last.grid);
  lab.status(
    'Seed ' +
      seed +
      '   Locks ' +
      report.placed +
      '/' +
      limit +
      '   Lines ' +
      report.lines +
      '   ' +
      report.end,
  );
  if (!calls) return lab.say('No decision requested yet. Hand the strategy a fresh readTurn(game) inside your loop.', 'prompt');
  if (failure !== 'none') return lab.say('The third request returns ' + (failure === 'invalid' ? 'a path without drop.' : 'null.') + ' Check the number of successful locks.', 'info');
  lab.say(
    greedy
      ? 'Greedy picks the best immediate board. Extend the same trial by one lock.'
      : 'Center drops straight down every turn. Watch the ending as you extend the run.',
  );
}
lab.button('One more lock', () => {
  limit = Math.min(24, limit + 1);
  draw();
});
lab.button('Replay from one', () => {
  limit = 1;
  draw();
});
lab.button('Greedy / center', () => {
  greedy = !greedy;
  draw();
});
lab.button('Next seed', () => {
  seed++;
  limit = 1;
  draw();
});
const slider = lab.slider('Lock limit', n => {limit = Math.max(1,n);draw();});
const fault = lab.button('Inject stop', () => {
  failure = failure === 'none' ? 'no-plan' : failure === 'no-plan' ? 'invalid' : 'none';
  fault.textContent = failure === 'none' ? 'Inject stop' : failure === 'no-plan' ? 'Try invalid path' : 'Remove fault';
  fault.classList.toggle('on',failure !== 'none');
  limit = Math.max(4,limit);
  draw();
});
draw();
