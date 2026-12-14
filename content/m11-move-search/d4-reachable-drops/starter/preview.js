import { createLab } from './lab.js';
import { dropDistance } from './engine/collision.js';
import { createPiece } from './engine/pieces.js';
import { boardFrom, scene, SCENES } from './src/scenarios.js';
import { reachableDrops } from './src/search.js';
import { landingKey, straightDrops } from './src/straight.js';
import { afterInput } from './src/turn.js';

const lab = createLab();
let playing;
let board, all, straight, index, step, targetKey;

function replayToCursor(choice, path) {
  let pose = board.piece;
  path.push(pose);
  if (!choice) return { pose, status: 'No routes yet' };
  const moves = choice.moves;
  if (!Array.isArray(moves) || moves.at(-1) !== 'drop')
    return { pose, status: 'This route needs an input list ending in drop.' };
  for (let i = 0; i < step; i++) {
    const input = moves[i];
    if (input === 'drop' && i === moves.length - 1) {
      pose = { ...pose, row: pose.row + dropDistance(board.grid, pose) };
    } else {
      const next = afterInput(board.grid, pose, input);
      if (!next) return { pose, status: 'Input ' + (i + 1) + ' refused: ' + input };
      pose = next;
    }
    path.push(pose);
  }
  if (step === moves.length && landingKey(pose) !== landingKey(choice.piece))
    return { pose, status: 'This route landed on different cells from the advertised target.' };
  return { pose, status: 'Input ' + step + '/' + moves.length + ' · ' + (moves[step] ?? 'landed') };
}

function draw() {
  const choice = all[index];
  const path = [];
  const { pose, status } = replayToCursor(choice, path);
  const length = choice?.moves?.length || 0;
  slider(step, length);
  auto.disabled = advance.disabled = !length;
  lab.board(0, 'Follow the route', board.grid, pose);
  lab.route(0, path);
  if (targetKey && !choice) {
    const targetGrid = board.grid.map((row) => row.slice());
    for (const cell of targetKey.split('/')) {
      const [row, col] = cell.split(',').map(Number);
      targetGrid[row][col] = board.piece.color;
    }
    lab.board(1, 'Target landing', targetGrid);
    lab.status('This target is missing from the returned routes.');
  } else {
    lab.board(1, 'Landing', board.grid, choice?.piece);
    const moves = choice?.moves ?? [];
    const excerpt = moves.slice(Math.max(0,step-2),step+4)
      .map((m,i) => i === Math.min(step,2) ? '[' + m + ']' : m).join(' ');
    lab.status(status + (excerpt ? '\n' + excerpt : ''));
  }
  lab.say(
    'Straight drops: ' +
      straight.size +
      ' · Reachable landings: ' +
      all.length +
      (choice
        ? straight.has(landingKey(choice.piece))
          ? ' · Also reachable from above.'
          : ' · Only the movement search found this landing.'
        : ''),
  );
}
function show(position, target) {
  stop();
  board = position;
  targetKey = target;
  straight = new Set(straightDrops(board.grid, board.piece).map((x) => landingKey(x.piece)));
  all = reachableDrops(board.grid, board.piece) ?? [];
  index = target
    ? all.findIndex((x) => landingKey(x.piece) === target)
    : Math.max(
        0,
        all.findIndex((x) => !straight.has(landingKey(x.piece))),
      );
  step = 0;
  draw();
}
SCENES.forEach(({ name }, i) => lab.button(name, () => show(scene(i))));
lab.button('Kick slot', () =>
  show(
    {
      grid: boardFrom(['##..######', '#..#######']),
      piece: createPiece('S'),
    },
    '18,2/18,3/19,1/19,2',
  ),
);
lab.button('Half-turn pocket', () =>
  show(
    { grid: boardFrom(['.#........', '..#.#.....', '..........', '....#.....']), piece: createPiece('J') },
    '18,1/18,2/18,3/19,3',
  ),
);
lab.button('Next landing', () => {
  stop();
  if (all.length) index = (index + 1) % all.length;
  step = 0;
  draw();
});
const advance = lab.button('Step input', () => {
  stop();
  if (Array.isArray(all[index]?.moves)) step = (step + 1) % (all[index].moves.length + 1);
  draw();
});
function stop() {
  clearInterval(playing);
  playing = null;
  auto.textContent = 'Play route';
}
const auto = lab.button('Play route', () => {
  if (playing) return stop();
  if (step === all[index].moves.length) step = 0;
  auto.textContent = 'Pause';
  playing = setInterval(() => {
    step++;
    draw();
    if (step >= all[index].moves.length) stop();
  }, 165);
});
const slider = lab.slider('Input', n => { stop(); step = n; draw(); });
show(scene(2));
