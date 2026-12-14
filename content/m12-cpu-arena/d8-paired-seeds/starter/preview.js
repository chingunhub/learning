import { createLab } from './lab.js';
import { createGrid } from './engine/grid.js';
import { CHALLENGER, trialMove } from './src/challenger.js';
import { compareTrials } from './src/compare.js';
import { WEIGHTS } from './src/rank.js';
import { runTrial } from './src/trial.js';
import { playInputs, seededGame } from './src/turn.js';

const lab = createLab();
const sets = [
  [3, 7, 21, 42],
  [11, 47, 68, 97],
];
const limit = 16;
const histories = new Map();
let group, original, changed, shownSeed, lock;

function recordTrial(seed, weights) {
  const inputs = [];
  const report = runTrial(seed, limit, (view) => {
    const pick = trialMove(view, weights);
    if (Array.isArray(pick?.moves)) inputs.push(pick.moves.slice());
    return pick;
  });
  // Rebuild the boards from successful locks. A strategy only needs to return controls.
  const replay = seededGame(seed);
  const boards = [createGrid()];
  for (const moves of inputs.slice(0, report.placed)) {
    if (!playInputs(replay, moves)) break;
    boards.push(replay.grid.map((row) => row.slice()));
  }
  return { boards, report };
}

function draw() {
  const r = compareTrials(original, changed);
  const pair = histories.get(shownSeed);
  ['Original weights', 'Your challenger'].forEach((label, i) => {
    const boards = pair?.[i].boards;
    const at = boards ? Math.min(lock, boards.length - 1) : 0;
    const heading = boards ? (i === 0 ? 'Original' : 'Challenger') + ' · lock ' + at : label;
    lab.board(i, heading, boards?.[at] ?? createGrid());
  });
  runPair.disabled = original.length >= sets[group].length;
  replayWorst.disabled = !histories.has(r.worst?.seed);
  previous.disabled = !pair || lock === 0;
  step.disabled = !pair || lock >= Math.max(pair[0].boards.length, pair[1].boards.length) - 1;
  divergence.disabled = !pair || pivot(pair) < 0;
  slider(lock, pair ? Math.max(...pair.map(r=>r.boards.length-1)) : 0);
  const endings = pair?.map(({ report }) => report.end + ' at ' + report.placed).join(' / ');
  lab.status(
    (group ? 'Holdout' : 'Practice') +
      ' · ' +
      original.length +
      '/4 seeds tested · ' +
      r.pairs.length +
      ' paired · W/D/L ' +
      [r.wins, r.draws, r.losses].join('/') +
      ' · Mean Δ ' +
      (r.meanDelta?.toFixed(2) ?? '—') +
      (pair ? '\nSeed ' + shownSeed + ' · Lock ' + lock + '\nOriginal / challenger: ' + endings : ''),
  );
  const pairs = r.pairs.map((p) => p.seed + ': ' + (p.delta > 0 ? '+' : '') + p.delta).join(' · ');
  const notes = [];
  if (r.worst) {
    notes.push(
      pairs + '\nWorst seed ' + r.worst.seed + ' · New top-outs ' + (r.newTopOuts.join(', ') || 'none'),
    );
  }
  if (pair?.some(({ report }) => report.end === 'invalid' || report.end === 'no-plan')) {
    notes.push('This seed has an interrupted trial. Inspect its stop reason and the last completed locks.');
  }
  if (!notes.length) {
    notes.push(
      original.length
        ? 'Trials collected: ' + original.length + '. Finish compareTrials to see the paired report.'
        : 'Run a pair to compare both weights over the same sixteen locks. Each well shows its last completed lock.',
    );
  }
  if (pair) {
    const first = pivot(pair);
    notes.push(first < 0 ? 'No board difference yet.' : 'Boards first differ at lock ' + first + '.');
  }
  lab.say(notes.join('\n'));
}
function reset(i) {
  group = i;
  original = [];
  changed = [];
  histories.clear();
  shownSeed = null;
  lock = 0;
  draw();
}
const runPair = lab.button('Run next pair', () => {
  const seed = sets[group][original.length];
  if (seed === undefined) return;
  const pair = [recordTrial(seed, WEIGHTS), recordTrial(seed, CHALLENGER)];
  original.push(pair[0].report);
  changed.push(pair[1].report);
  histories.set(seed, pair);
  shownSeed = seed;
  lock = Math.max(pair[0].boards.length, pair[1].boards.length) - 1;
  draw();
});
const replayWorst = lab.button('Replay worst', () => {
  shownSeed = compareTrials(original, changed).worst.seed;
  lock = 0;
  draw();
});
const previous = lab.button('Previous lock', () => {
  lock--;
  draw();
});
const step = lab.button('Next lock', () => {
  lock++;
  draw();
});
lab.button('Practice seeds', () => reset(0));
lab.button('Holdout seeds', () => reset(1));
function pivot(pair) {
  const [a,b] = pair.map(r=>r.boards);
  for (let i = 1; i < Math.max(a.length, b.length); i++) {
    if (JSON.stringify(a[i]) !== JSON.stringify(b[i])) return i;
  }
  return -1;
}
const divergence = lab.button('First change', () => {
  lock = pivot(histories.get(shownSeed));
  draw();
});
const slider = lab.slider('Lock', n => {lock=n;draw();});
reset(0);
