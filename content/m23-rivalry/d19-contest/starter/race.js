// A turn-by-turn viewer for the learner's experiment. Each entrant plays
// one piece before the next round. Wall time never changes the score.
import { paint } from './viewer.js';
import { timeline } from './replay.js';
import { readTurn } from './cpu/turn.js';
import { drawAvatar } from '@blockfall/art';
import './race.css';

const names = {
  master: 'Master',
  perfect: 'Perfect',
  stacker: 'Stacker',
  speed: 'Speed Demon',
  counter: 'Counter',
  wide: '4-Wide',
  adaptive: 'Adaptive',
};
const $ = (id) => document.getElementById(id);
const el = (name, text) => {
  const item = document.createElement(name);
  item.textContent = text;
  return item;
};

export function openArena(step, { choose, contest }) {
  $('root').className = 'race';
  $('root').innerHTML = `
    <nav>
      <label>Seed <input id="seed" type="number" min="1" max="999999" value="4"></label>
      <select id="laps" aria-label="Placements per entrant">
        <option value="36">36 turns</option><option value="100">100 turns</option><option value="200">200 turns</option>
      </select>
      <button id="reset">Reset</button>
    </nav>
    <section>
      <button id="play">Run</button><button id="step">Step</button>
      <select id="pace" aria-label="Experiment pace"><option value="370">Slow</option><option value="140" selected>Fast</option><option value="0">Max</option></select>
      <span id="turn"></span>
    </section>
    <div id="inspect">
      <canvas id="field" width="480" height="960" role="img"></canvas>
      <article><canvas width="320" height="320" aria-hidden="true" id="face"></canvas>
        <strong id="who"></strong><div id="track"></div>
        <div id="metrics"></div>
        <button id="again">Last move</button>
      </article>
    </div>
    <label id="judge">Rank by <select id="metric"><option value="score">Points</option><option value="bestCombo">Best combo</option><option value="bestChain">Best B2B</option><option value="spins">Spin clears</option><option value="quads">Four lines</option><option value="perfects">Perfect clears</option></select></label>
    <div id="standings" aria-label="Standings"></div>
    <div id="status" role="status"></div>`;
  let players,
    turn,
    selected = 'master',
    match,
    timer = 0,
    replay = 0,
    running = false;
  function current() {
    return players.find((run) => run.face === selected);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(timer);
    clearInterval(replay);
    replay = 0;
    $('play').textContent = 'Run';
  }
  function detail() {
    const run = current(),
      g = run.game;
    const last = run.last;
    paint($('field'), { grid: g.grid, piece: run.out ? null : g.piece });
    const mood = run.out
      ? 'stun'
      : run.placed > 0 && g.combo > 3
        ? 'hype'
        : run.perfects
          ? 'bliss'
          : g.backToBack >= 3
            ? 'smug'
            : 'focus';
    drawAvatar($('face').getContext('2d'), selected, { mood, since: 0 }, 0.5, -1, true);
    $('field').setAttribute(
      'aria-label',
      names[selected] + ', ' + g.lines + ' lines, ' + g.score + ' points',
    );
    $('who').textContent = names[selected];
    $('track').textContent = run.out
      ? 'Out'
      : last
        ? names[last.style] + ' · ' + last.reason
        : 'Ready';
    $('metrics').textContent =
      'Spin clears ' +
      run.spins +
      ' · Quads ' +
      run.quads +
      '\nPerfect clears ' +
      run.perfects +
      '\nBest B2B ' +
      run.bestChain +
      ' · Combo ' +
      run.bestCombo +
      '\nMean ' +
      (run.placed ? (run.time / run.placed).toFixed(2) : '—') +
      ' ms';
    $('again').disabled = !last || running;
    $('again').textContent = replay ? 'Stop replay' : 'Last move';
  }
  function reset() {
    stop();
    const seed = Math.max(1, Math.min(999999, Math.trunc(Number($('seed').value)) || 1));
    $('seed').value = seed;
    players = choose.cast.map((face) => ({ ...contest.entrant(face, seed), time: 0 }));
    match = Number($('laps').value);
    turn = 0;
    draw();
  }
  const header = el('div', '');
  for (const label of ['#', 'Rival', 'Points', 'Lines', 'Best run'])
    header.append(el('span', label));
  $('standings').append(header);
  const buttons = new Map();
  for (const face of choose.cast) {
    const b = el('button', '');
    for (let i = 0; i < 5; i++) b.append(el('span', ''));
    b.onclick = () => {
      if (replay) stop();
      if (next) pauseRound();
      selected = face;
      draw();
    };
    buttons.set(face, b);
    $('standings').append(b);
  }
  function draw() {
    const metric = $('metric').value;
    const order = contest.order(players, metric);
    const lastColumn = metric === 'score' ? 'bestCombo' : metric;
    header.lastChild.textContent = {
      bestCombo: 'Combo',
      bestChain: 'B2B',
      spins: 'Spins',
      quads: 'Quads',
      perfects: 'PC',
    }[lastColumn];
    let rank = 0;
    const leaders = [];
    order.forEach((run, i) => {
      const prev = order[i - 1];
      if (
        !prev ||
        run.out !== prev.out ||
        run.game.score !== prev.game.score ||
        run.game.lines !== prev.game.lines ||
        run[metric] !== prev[metric]
      )
        rank = i + 1;
      if (rank === 1) leaders.push(names[run.face]);
      const b = buttons.get(run.face);
      b.setAttribute('aria-pressed', String(run.face === selected));
      b.style.order = i + 1;
      const values = [
        rank,
        names[run.face],
        run.game.score,
        run.game.lines,
        run.out ? 'Out' : run[lastColumn],
      ];
      values.forEach((v, n) => (b.children[n].textContent = v));
    });
    detail();
    $('turn').textContent = turn + ' / ' + match;
    const done = turn >= match || players.every((p) => p.out);
    if (done && running) stop();
    $('step').disabled = done || running;
    $('play').disabled = done;
    $('play').textContent = running ? 'Pause' : 'Run';
    $('status').textContent = done
      ? 'Finished · ' + leaders.join(' & ') + (leaders.length > 1 ? ' tie.' : ' leads.')
      : 'Same seed · Select a rival to inspect its decisions.';
    $('again').disabled = !current().last || running;
  }
  let lastTime = 0,
    next = 0;
  function one() {
    const run = players[next];
    if (!run.out) {
      const before = readTurn(run.game);
      const start = performance.now();
      if (contest.tick(run)) run.before = before;
      run.time += performance.now() - start;
    }
    next++;
    if (next === players.length) {
      next = 0;
      turn++;
      draw();
    }
  }
  function loop(now) {
    if (!running) return;
    if (next > 0 || now - lastTime >= Number($('pace').value)) {
      if (!next) lastTime = now;
      // Yield between seats on machines with slower searches.
      const start = performance.now();
      do {
        one();
      } while (next && performance.now() - start < 7);
    }
    if (running) timer = requestAnimationFrame(loop);
  }
  $('metric').onchange = () => {
    if (replay) stop();
    if (!next) draw();
  };
  function pauseRound() {
    stop();
    // Don't present a table in which some bots have an extra turn.
    while (next) one();
    draw();
  }
  $('reset').onclick =
    $('laps').onchange =
    $('seed').onchange =
      () => {
        next = 0;
        reset();
      };
  $('step').onclick = () => {
    stop();
    do {
      one();
    } while (next);
  };
  $('play').onclick = () => {
    if (running) {
      pauseRound();
      return;
    }
    stop();
    running = true;
    draw();
    timer = requestAnimationFrame(loop);
  };
  $('again').onclick = () => {
    if (replay) {
      stop();
      draw();
      return;
    }
    const run = current();
    const frames = timeline(run.before, run.last.moves);
    let i = 0;
    $('again').textContent = 'Stop replay';
    replay = setInterval(() => {
      if (i === frames.length) {
        stop();
        draw();
        return;
      }
      const f = frames[i++];
      paint($('field'), f.view);
      $('track').textContent = i + ' · ' + f.input;
    }, 160);
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseRound();
  });
  reset();
}
