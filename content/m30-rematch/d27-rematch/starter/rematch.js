// A visual notebook for two runs on each seed. The measurements use the
// learner's sample and compare. Replay uses the earlier engine independently.
import { paint } from './viewer.js';
import { timeline } from './replay.js';
import { drawAvatar } from '@blockfall/art';
import './rematch.css';

const $ = (id) => document.getElementById(id);
const columns = ['A · Original', 'B · Revised'];
const measures = {
  triples: 'T-spin triples',
  doubles: 'T-spin doubles',
  perfects: 'Perfect clears',
  full: 'Full spin clears',
  quads: 'Four-line clears',
  bestCombo: 'Peak combo',
  bestChain: 'Peak B2B',
  placed: 'Locks',
};
const names = {
  master: 'Master',
  perfect: 'Perfect',
  speed: 'Speed Demon',
  adaptive: 'Adaptive',
  wide: '4-Wide',
  stacker: 'Stacker',
  counter: 'Counter',
};
const preferred = {
  master: 'triples',
  perfect: 'perfects',
  speed: 'doubles',
  adaptive: 'full',
  wide: 'bestCombo',
  stacker: 'quads',
  counter: 'placed',
};

export function openArena(_step, { choose, expert, evidenceRun }) {
  const root = $('root');
  root.className = 'rematch';
  root.innerHTML = `
    <nav>
      <select id="who" aria-label="Bot"></select>
      <label>Seed <input id="seed" type="number" min="1" max="999999" value="4"></label>
      <select id="count" aria-label="Number of seeds">
        <option value="1">1 seed</option><option value="4">4 seeds</option><option value="8">8 seeds</option>
        <option value="24">101–124</option>
      </select>
      <button id="reset">Reset</button>
    </nav>
    <section id="race-controls">
      <button id="play">Run</button><button id="step">Step</button>
      <select id="pace" aria-label="Experiment pace"><option value="0">Fast</option>
        <option value="210">Watch</option><option value="590">Slow</option></select>
      <span id="turn"></span>
    </section>
    <div id="comparison">
      ${columns
        .map(
          (name, c) => `<article>
        <header><canvas width="160" height="160" id="face-${c}" aria-hidden="true"></canvas>
          <div><strong>${name}</strong><small id="cost-${c}"></small></div>
        </header>
        <canvas id="well-${c}" width="480" height="960" role="img" aria-label="${name} board"></canvas>
        <div id="move-${c}"></div>
      </article>`,
        )
        .join('')}
    </div>
    <section id="findings">
      <select id="metric" aria-label="Compare"></select>
      <strong id="value"></strong>
    </section>
    <div id="matches"></div>
    <div id="race-tape" hidden>
      <div id="ribbon"><b>A</b><b>B</b>
        <div id="strips">
          <canvas width="960" height="80" id="bands" role="img" aria-label="Clears by turn"></canvas>
          <input type="range" id="turnscan" aria-label="Turn within this seed" min="1" max="48">
        </div>
      </div>
      <div id="race-events">
        <span>Highlights</span>
        <button id="older" aria-label="Previous highlight">‹</button>
        <button id="newer" aria-label="Next highlight">›</button>
        <button id="best" title="Replay the strongest finish">Best turn</button>
      </div>
    </div>
    <section>
      <select id="clips" aria-label="Replay turn"></select>
      <button id="again">Replay</button>
      <button id="live">Latest</button>
    </section>
    <label id="scrub">Input <input type="range" min="0" max="1" id="input"><span id="index"></span></label>
    <div id="status" role="status"></div>`;
  for (const [k, name] of Object.entries(names)) $('who').add(new Option(name, k));
  for (const [k, name] of Object.entries(measures)) $('metric').add(new Option(name, k));
  let face, seed, limit, runs, log, cost, turn, playing, handle, frame, replay, last;
  const actual = () => runs.at(-1);
  const complete = () =>
    Array.isArray(actual()) && runs.length >= limit && (turn === 48 || actual().every((r) => r.out));
  function stop() {
    cancelAnimationFrame(handle);
    clearInterval(replay);
    replay = playing = false;
    $('play').textContent = complete() ? 'Run again' : 'Run';
  }
  let customSeed = $('seed').value;
  function reset() {
    if (runs) stop();
    face = $('who').value;
    if (!$('seed').readOnly) customSeed = $('seed').value;
    $('seed').readOnly = $('count').value === '24';
    $('seed').value = $('seed').readOnly ? '101' : customSeed;
    seed = Math.min(999999, Math.max(1, Math.trunc(+$('seed').value) || 1));
    $('seed').value = seed;
    limit = +$('count').value;
    runs = [evidenceRun.pair(face, seed)];
    log = [];
    cost = [0, 0];
    frame = null;
    turn = 0;
    if (!Array.isArray(actual()) || actual().length !== 2 || !actual().every((r) => r?.game)) {
      for (const id of ['clips', 'input', 'metric']) $(id).disabled = true;
      $('play').disabled = $('step').disabled = $('again').disabled = $('live').disabled = true;
      $('status').textContent = 'Implement pair first. Each seed needs two separate games.';
      return;
    }
    $('play').disabled = false;
    $('play').textContent = 'Run';
    $('clips').replaceChildren(new Option('Latest turn', '-1'));
    draw();
  }
  function summary() {
    const metric = $('metric').value;
    const info = evidenceRun.compare(runs, metric);
    if (!info) {
      $('value').textContent = 'Finish compare';
      return;
    }
    $('value').textContent = info.before + ' → ' + info.after;
    const done = runs.length - Number(turn < 48 && !actual().every((r) => r.out));
    const unit = metric.startsWith('best') ? 'Sum of peaks' : 'Total';
    $('matches').textContent =
      unit +
      ' · Revised leads ' +
      info.wins +
      ' · tied ' +
      info.draws +
      ' · behind ' +
      info.losses +
      ' · ' +
      done +
      '/' +
      limit +
      ' complete';
  }
  // Both rows share the same scale. A brighter mark means a spin, four or perfect clear.
  function chart() {
    const entry = frame?.entry ?? log.at(-1);
    $('race-tape').hidden = !entry;
    if (!entry) return;
    const g = $('bands').getContext('2d');
    g.clearRect(0, 0, 960, 80);
    const from = log.indexOf(entry) - entry.n + 1;
    const count = Math.min(log.length - from, 48);
    for (let n = 0; n < 48; n++)
      for (let i = 0; i < 2; i++) {
        const clip = n < count ? log[from + n] : null;
        const light = clip?.samples[i]?.cleared;
        const hi = clip?.important[i];
        const h = hi ? 33 : light ? 10 + 5 * light : 5;
        g.fillStyle = hi ? (i ? '#9ceada' : '#ffda92') : light ? '#899fcd' : clip ? '#425674' : '#253451';
        g.fillRect(n * 20 + 2, i * 40 + 36 - h, 16, h);
      }
    g.strokeStyle = '#fff';
    g.lineWidth = 3;
    g.strokeRect((entry.n - 1) * 20 + 1.5, 2, 17, 76);
    $('turnscan').value = entry.n;
    $('turnscan').setAttribute('aria-valuetext', 'Seed ' + entry.seed + ' · Turn ' + entry.n);
    $('bands').setAttribute('aria-label', 'A and B clears · seed ' + entry.seed + ' · ' + count + ' turns');
    $('turnscan').oninput = () => show(from + Math.min(+$('turnscan').value, count) - 1);
    const pointer = log.indexOf(entry);
    const hot = (p) => p.important.some(Boolean);
    const prev = log.findLastIndex((p, i) => i < pointer && hot(p));
    const next = log.findIndex((p, i) => i > pointer && hot(p));
    $('older').disabled = prev === -1;
    $('newer').disabled = next === -1;
    $('older').onclick = () => show(prev);
    $('newer').onclick = () => show(next);
    $('best').disabled = !log.some(hot);
  }
  $('best').onclick = () => {
    let value = 0,
      best = 0;
    log.forEach((item, n) =>
      item.tags.forEach((tag, j) => {
        if (!item.important[j]) return;
        const weight = /triple/.test(tag)
          ? 7
          : /Perfect/.test(tag)
            ? 6
            : /double/.test(tag)
              ? 4
              : item.important[j]
                ? 2
                : 0;
        if (weight > value) {
          value = weight;
          best = n;
        }
      }),
    );
    show(best);
    $('again').click();
  };
  function draw() {
    const entry = frame?.entry;
    const current = entry ?? log.at(-1);
    const pos = Number($('input').value);
    const parts = [];
    const label = current ? 'Seed ' + current.seed + ' · ' + current.n + '/48' : 'Seed ' + seed + ' · 0/48';
    $('turn').textContent = label;
    for (let i = 0; i < 2; i++) {
      const run = actual()[i];
      const tape = frame?.tapes[i];
      const slice = tape?.[Math.min(pos, tape.length - 1)];
      const view = slice?.view ??
        (entry ? entry.out[i] : null) ?? {
          grid: run.game.grid,
          piece: run.out ? null : run.game.piece,
        };
      const msg = current?.tags[i] || 'Ready';
      const mood = /Perfect|triple/i.test(msg)
        ? 'bliss'
        : /spin/i.test(msg)
          ? 'hype'
          : msg === 'Out'
            ? 'stun'
            : 'focus';
      paint($('well-' + i), view);
      drawAvatar($('face-' + i).getContext('2d'), face, { mood, since: 0 }, 0.6, -1, true);
      const count = runs.reduce((n, p) => n + p[i].placed, 0);
      $('cost-' + i).textContent = count ? (cost[i] / count).toFixed(2) + ' ms / turn' : 'No samples';
      const state = slice
        ? slice.input + (slice.kicked ? ' · kick' : '') + (slice.rows ? ' · ' + slice.rows + ' lines' : '')
        : msg;
      $('move-' + i).textContent = state;
      $('well-' + i).setAttribute('aria-label', columns[i] + ', ' + label + ', ' + state);
      if (frame) parts.push(columns[i] + ' · ' + msg);
    }
    $('scrub').hidden = !frame;
    $('index').textContent = frame ? pos + '/' + $('input').max : '';
    $('step').disabled = complete();
    $('again').disabled = $('clips').disabled = !log.length;
    $('live').disabled = !frame;
    $('again').textContent = replay ? 'Pause' : 'Replay';
    $('status').textContent = frame
      ? parts.join('   /   ')
      : !log.length
        ? limit === 24
          ? 'Reproduce the lesson with your own code. Run 24 pairs, then compare the totals.'
          : face === 'master' && seed === 4
            ? 'Try Master on seed 4. Look for turn 22.'
            : 'Run both versions from the same bag.'
        : playing
          ? 'Timing includes the decision and its verification. Change pace without resetting.'
          : 'Drag across a seed to inspect each turn. Bright marks are highlights.';
    summary();
    chart();
  }
  function playTurn() {
    if (complete()) return;
    if (turn === 48 || actual().every((r) => r.out)) {
      runs.push(evidenceRun.pair(face, seed + runs.length));
      turn = 0;
    }
    turn++;
    const entry = {
      n: turn,
      seed: seed + runs.length - 1,
      tags: [],
      samples: [],
      out: [],
      important: [],
    };
    const highlights = [];
    for (const [i, run] of actual().entries()) {
      const prev = run.perfects;
      const start = performance.now();
      const item = evidenceRun.sample(run, i ? expert.expert : choose.choose);
      cost[i] += performance.now() - start;
      entry.samples.push(item);
      entry.out.push(item ? null : { grid: run.game.grid.map((r) => r.slice()), piece: null });
      const t = item?.spin === 'full' && item.cleared;
      const tag = !item
        ? run.out
          ? 'Out'
          : 'Check sample'
        : run.perfects > prev
          ? 'Perfect clear'
          : t
            ? (item.moves[0] === 'hold'
                ? (item.before.hold ?? item.before.next[0])
                : item.before.piece.type) +
              '-spin ' +
              ['', 'single', 'double', 'triple'][item.cleared]
            : item.cleared === 4
              ? 'Four lines'
              : (run.last?.reason ?? 'Move');
      entry.tags.push(tag);
      entry.important.push(!!t || run.perfects > prev || item?.cleared === 4);
      if (entry.important[i]) highlights.push((i ? 'B ' : 'A ') + tag);
    }
    $('clips').add(
      new Option(
        entry.seed + ' · ' + turn + (highlights.length ? ' · ' + highlights.join(' / ') : ''),
        String(log.length),
      ),
    );
    log.push(entry);
    if (complete()) stop();
    draw();
  }
  function live() {
    frame = null;
    $('clips').value = '-1';
  }
  function show(i) {
    stop();
    if (i < 0) {
      live();
      draw();
      return;
    }
    const entry = log[i];
    const tapes = entry.samples.map((s) => (s ? timeline(s.before, s.moves) : []));
    frame = { entry, tapes };
    $('clips').value = String(i);
    $('input').max = Math.max(0, ...tapes.map((t) => t.length - 1));
    $('input').value = 0;
    draw();
  }
  $('clips').onchange = () => show(+$('clips').value);
  $('live').onclick = () => show(-1);
  $('input').oninput = () => {
    stop();
    draw();
  };
  $('again').onclick = () => {
    if (replay) {
      stop();
      draw();
      return;
    }
    if (!frame) show(log.length - 1);
    if (+$('input').value >= +$('input').max) $('input').value = 0;
    replay = setInterval(() => {
      $('input').value = +$('input').value + 1;
      if (+$('input').value === +$('input').max) stop();
      draw();
    }, 185);
    draw();
  };
  function animate(now) {
    if (now - last >= +$('pace').value) {
      last = now;
      playTurn();
    }
    if (playing) handle = requestAnimationFrame(animate);
  }
  $('step').onclick = () => {
    stop();
    live();
    playTurn();
  };
  $('play').onclick = () => {
    if (playing) {
      stop();
      draw();
      return;
    }
    stop();
    live();
    if (complete()) reset();
    playing = true;
    last = -Infinity;
    $('play').textContent = 'Pause';
    handle = requestAnimationFrame(animate);
  };
  $('who').onchange = () => {
    $('metric').value = preferred[$('who').value];
    reset();
  };
  $('metric').onchange = summary;
  $('seed').onchange = $('count').onchange = $('reset').onclick = reset;
  reset();
}
