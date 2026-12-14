import { BLANK, HEIGHT, makeWorld, validPuzzle } from './src/rules.js';
import { examples, demonstration } from './fixtures.js';
import { mountBrush, showLanding } from './fields.js';
import { el, on, pressed, say, visible, copy } from './surface.js';

export function workshop(api, enter, loadProof) {
  let number = api.solve && !api.race ? 3 : 0;
  let puzzle = structuredClone(examples[number].puzzle);
  let undo = [];
  let paths = [];
  let ink = '#';
  const note = (text) => say('message', text);

  function useInk(value) {
    ink = value;
    pressed('paint', ink === '#');
    pressed('erase', ink === '.');
    el('cells').classList.toggle('erasing', ink === '.');
  }
  const draw = mountBrush(el('cells'), (cells) => change(api.brush.paint(puzzle.rows, cells, ink)));
  const name = () => examples[number]?.name ?? 'Custom';
  const route = () => examples[number]?.route;
  let worker = null;
  let timer;
  function cancel() {
    if (!worker) return;
    worker.terminate();
    worker = null;
    clearTimeout(timer);
    say('solve', 'Solve');
    el('solve').removeAttribute('aria-busy');
  }
  window.addEventListener('pagehide', cancel);
  function refresh() {
    cancel();
    const { rows, queue, goal } = puzzle;
    draw(rows);
    say('board-title', name());
    say('filled', rows.join('').split('#').length - 1 + ' blocks');
    say('goal-tag', (goal === 'spin' ? 'T-spin' : 'Perfect') + ' · ' + (queue || '–'));
    el('preset').value = String(number);
    el('pieces').value = queue;
    el('goal').value = goal;
    el('undo').disabled = !undo.length;
    el('code').value = api.code?.share(puzzle) ?? '';
    el('copy-code').disabled = !el('code').value;
    const valid = validPuzzle(puzzle);
    for (const id of ['try', 'duel', 'solve', 'land']) el(id).disabled = !valid;
    const warning = rows.some((row) => !row.includes('.'))
      ? 'Leave a gap in each row.'
      : !/^[IOTSZJL]{1,4}$/.test(queue)
        ? 'Use one to four letters from I O T S Z J L.'
        : goal === 'spin' && !queue.endsWith('T')
          ? 'End the queue with T for a spin.'
          : '';
    say(
      'validation',
      warning ||
        (goal === 'spin' ? 'End with a full T-spin clear.' : 'Leave the well empty on your last drop.'),
    );
    el('validation').classList.toggle('error', !valid);
    visible('paths', false);
    showLanding(null);
    paths = [];
  }

  function select(index, value) {
    number = index;
    puzzle = structuredClone(value ?? examples[index]?.puzzle ?? puzzle);
    undo = [];
    refresh();
    note('Drag to draw. Each stroke counts as one edit.');
  }
  function change(rows) {
    if (rows === null) return note('No room at the top. Clear a cell or undo the last edit.');
    if (rows.join('') === puzzle.rows.join('')) return note('No cells changed. Check your ink and brush.');
    undo.push({ rows: puzzle.rows, number });
    if (undo.length > 80) undo.shift();
    puzzle.rows = rows;
    number = -1;
    refresh();
    note('Play to test the new route.');
  }
  function updateSpec() {
    const queue = el('pieces').value.toUpperCase();
    const goal = el('goal').value;
    if (queue === puzzle.queue && goal === puzzle.goal) return;
    puzzle = { ...puzzle, queue, goal };
    number = -1;
    undo = [];
    refresh();
    note('');
  }
  on('paint', () => useInk('#'));
  on('erase', () => useInk('.'));
  on('undo', () => {
    const previous = undo.pop();
    if (!previous) return;
    number = previous.number;
    puzzle.rows = previous.rows;
    refresh();
    note('Last stroke undone.');
  });
  on('blank', () => change(Array(HEIGHT).fill(BLANK)));
  on('lift', () => change(api.brush.lift(puzzle.rows, Number(el('gap').value))));
  el('pieces').addEventListener('input', updateSpec);
  el('goal').addEventListener('change', updateSpec);
  on('copy-code', () => copy('code'));
  on('restore', () => {
    el('code').value = api.code.share(puzzle) ?? '';
    note('Latest code for the board on screen.');
  });
  on('read', () => {
    const value = api.code.readCode(el('code').value);
    if (!value) return note('Invalid board code. Your current puzzle is unchanged.');
    const index = examples.findIndex((sample) => api.code.share(sample.puzzle) === api.code.share(value));
    select(index, value);
    note('Board loaded. Check the goal, piece order and gaps.');
  });
  on('try', () => enter(false));
  on('duel', () => enter(true, 'best'));

  function label(note) {
    const spin = note.spin === 'full' ? 'T-spin' : note.spin === 'mini' ? 'Mini' : 'Drop';
    return note.perfect ? 'Perfect clear' : spin + ' · ' + note.rows + (note.rows === 1 ? ' line' : ' lines');
  }
  const selected = () => paths[el('route').selectedIndex];
  function read() {
    const path = selected();
    say('path-keys', path?.split('').join(' ') ?? '');
    showLanding(null);
    if (!path) return;
    // Use the student's driver, so the preview can disagree with a broken search.
    const world = makeWorld({ seed: 8, puzzle });
    for (const key of path) {
      api.drive.drive(world, key);
      if (world.locks) break;
    }
    const preview = showLanding(world.last, world.game.grid.length);
    say('placement', preview ? 'First lock · ' + preview : 'No lock. Check the path.');
  }
  function scrollRoute(by) {
    const picker = el('route');
    picker.selectedIndex = (picker.selectedIndex + by + paths.length) % paths.length;
    read();
  }
  on('prev-route', () => scrollRoute(-1));
  on('next-route', () => scrollRoute(1));
  function list(entries) {
    paths = entries.map((item) => item.path);
    const select = el('route');
    select.replaceChildren();
    for (const [i, item] of entries.entries()) select.add(new Option(i + 1 + ' · ' + item.label, i));
    visible('prev-route', paths.length > 1);
    visible('next-route', paths.length > 1);
    visible('paths', paths.length > 0);
    read();
  }
  el('route').addEventListener('change', read);
  on('land', () => {
    cancel();
    const world = makeWorld({ seed: 8, puzzle });
    const moves = api.routes.routes(world.game.grid, puzzle.queue[0]);
    list(moves.map((m) => ({ path: m.path, label: label(m.note) + ' · ' + m.path })));
    note(
      moves.length
        ? moves.length + ' legal landings. The outline shows where the first piece locks.'
        : 'No landings returned. Check the spawn and the route queue.',
    );
  });
  function verdict(answer) {
    if (
      !answer ||
      !Number.isInteger(answer.used) ||
      !['solved', 'limit', 'impossible'].includes(answer.status)
    )
      return note('Check the result from solve. It needs status, path and used.');
    if (answer.used === 0 && el('budget').valueAsNumber > 0 && answer.status === 'limit')
      return note('No boards examined. Check the first visit in solve.');
    const count = answer.used + (answer.used === 1 ? ' board' : ' boards');
    list([]);
    if (answer.status === 'limit') return note('Limit reached · ' + count + '. A win may still exist.');
    if (answer.status === 'impossible') return note('Impossible · ' + count + '. Every route failed.');
    if (typeof answer.path !== 'string' || !/^[LRDCZASX]{1,300}$/.test(answer.path))
      return note('The winning route needs a short sequence of valid keys.');
    const proof = demonstration(api.tape, puzzle, answer.path);
    if (
      !answer.path.endsWith('X') ||
      answer.path.split('X').length - 1 !== puzzle.queue.length ||
      api.judge.judge(proof) !== proof.events.at(-1)?.frame
    )
      return note('Proof failed in the engine. Compare the simulated locks with the replay.');
    list([{ path: answer.path, label: 'Winning route' }]);
    note('Solved · ' + count + '. Verified by replaying every input.');
  }

  el('budget').addEventListener('input', () => {
    if (worker) note('Budget changed. Start a new search.');
    cancel();
  });
  on('solve', () => {
    if (worker) {
      cancel();
      return note('Search cancelled. The puzzle is unchanged.');
    }
    const budget = el('budget').valueAsNumber;
    if (!Number.isInteger(budget) || budget < 0 || budget > 100)
      return note('Choose a whole number from 0 to 100 boards.');
    list([]);
    const url = URL.createObjectURL(new Blob([api.planner], { type: 'text/javascript' }));
    try {
      worker = new Worker(url);
    } catch {
      // A host can forbid worker URLs. Keep short examples playable in that case.
      if (budget <= 8) return verdict(api.solve.solve(puzzle, budget));
      return note('This browser blocked the worker. Try a budget of 8 or less.');
    } finally {
      URL.revokeObjectURL(url);
    }
    const job = worker;
    say('solve', 'Cancel');
    el('solve').setAttribute('aria-busy', 'true');
    note('Checking routes for ' + puzzle.queue + '. You can keep editing.');
    timer = setTimeout(() => {
      if (job !== worker) return;
      cancel();
      note('Search interrupted. Try a smaller budget or check the stop conditions.');
    }, 20000);
    job.onmessage = ({ data }) => {
      if (job !== worker) return;
      cancel();
      if (data.error) return note('Search stopped · ' + data.error);
      verdict(data.answer);
    };
    job.onerror = (event) => {
      if (job !== worker) return;
      event.preventDefault();
      cancel();
      note('Search interrupted. Check solve and try again.');
    };
    job.postMessage({ puzzle, budget });
  });
  on('prove', () => {
    if (selected()) loadProof(demonstration(api.tape, puzzle, selected()));
  });
  useInk('#');
  refresh();
  return { select, name, route, puzzle: () => puzzle, cancel };
}
