// Build two local copies from the finished game. The server never sees an
// edit. The winner on the real result screen cannot change during a replay.
import { el, on } from './wire.js';
import { label } from './netScreen.js';
import { time } from './modes/card.js';
import { picture } from './src/snapshot.js';
import { tickMs } from './src/round.js';
import { firstChange } from './replay/difference.js';
import './replay.css';

const views = (world) => world.match.seats.map(picture);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const names = {
  ' ': 'Drop',
  ArrowLeft: 'Left',
  ArrowRight: 'Right',
  ArrowDown: 'Down',
  ArrowUp: 'Turn',
  a: '180°',
  v: 'Zone',
  c: 'Hold',
};

export function replayDesk(api) {
  const { watch } = api.parts.record;
  const { ui } = api;
  let tape = null,
    expected = 0,
    loaded = false,
    reviewing = false,
    playing = false;
  let tick = 0,
    cursor = 0,
    then = 0,
    exact,
    branch,
    drift = -1,
    player = 0;
  const controls = document.createElement('div');
  controls.id = 'cinema';
  controls.hidden = true;
  controls.innerHTML = `<div>
      <button id="play-film">Play</button>
      <button id="rewind" aria-label="Previous tick">−1</button>
      <input id="frame" type="range" min="0" value="0" step="1" aria-label="Replay tick">
      <button id="forward" aria-label="Next tick">+1</button>
      <select id="speed" aria-label="Replay speed"><option value="0.25">¼×</option><option value="0.5">½×</option><option value="1" selected>1×</option><option value="3">3×</option></select>
    </div>
    <div>
      <label>Omit <select aria-label="Remove inputs on this tick" id="edit"></select></label>
      <button id="switch-view" hidden>Other seat</button>
      <button id="mismatch" hidden>First difference</button>
      <button id="back-result">Result</button>
    </div>
    <span id="film-state"></span>`;
  el('desk').insertBefore(controls, el('notice'));
  const replay = document.createElement('button');
  replay.id = 'open-film';
  replay.textContent = 'Replay match';
  replay.hidden = true;
  el('desk').insertBefore(replay, el('leave'));

  function show(n) {
    if (!reviewing) return;
    const original = exact(n);
    tick = original.ticks;
    const other = branch?.(tick);
    const data = api.state();
    el('frame').value = tick;
    el('rewind').disabled = tick <= 0;
    el('forward').disabled = tick >= tape.ticks;
    let boards = views(original),
      players = data.players;
    if (other) {
      players = [{ name: 'Recorded' }, { name: 'Edited' }];
      boards = [boards[player], views(other)[player]];
    }
    const seconds = time(tick * tickMs);
    const title = 'Tick ' + tick + ' / ' + tape.ticks + ' · ' + seconds;
    const entry = tape.actions.find((a) => a.tick === tick);
    const detail = other
      ? data.players[player].name + ' · ' + (same(boards[0], boards[1]) ? 'Same view' : 'Different')
      : entry
        ? describe(entry)
        : '';
    ui.present({
      kind: 'state',
      phase: 'review',
      review: true,
      compare: !!other,
      source: other ? player : null,
      seat: -1,
      round: data.round,
      rule: tape.rule,
      tick,
      ms: tick * tickMs,
      boards,
      players,
      label: title + (detail ? ' · ' + detail : ''),
    });
  }
  function stop() {
    playing = false;
    label('play-film', 'Play');
  }
  function seek(n) {
    stop();
    show(n);
  }
  function describe(entry) {
    const keys = entry.keys.flatMap((key, i) =>
      key ? [(i ? 'B ' : 'A ') + (names[key] || (key.startsWith('up:') ? 'Let go' : key))] : [],
    );
    return keys.join(' + ') || 'Release';
  }
  function fault() {
    const index = Number(el('edit').value);
    const entry = tape.actions[index];
    const note = el('film-state');
    el('switch-view').hidden = !entry;
    el('mismatch').hidden = true;
    branch = null;
    drift = -1;
    if (!entry) {
      check();
      seek(tick);
      return;
    }
    player = entry.keys[0] ? 0 : 1;
    const a = watch(tape),
      b = watch(tape, index);
    // A refused move can leave the same board immediately but affect a
    // later repeat. Compare both wells for up to two more seconds.
    const read = (seek) => (n) => {
      const [left, right] = views(seek(n));
      return { left: JSON.stringify(left), right: JSON.stringify(right) };
    };
    const change = firstChange(entry.tick, Math.min(entry.tick + 100, tape.ticks), read(a), read(b));
    drift = change?.frame ?? -1;
    if (change) player = change.field === 'left' ? 0 : 1;
    branch = watch(tape, index);
    if (drift >= 0) {
      note.textContent = 'First visible difference at tick ' + drift + '. Same seat on both sides.';
      el('mismatch').hidden = false;
    } else
      note.textContent =
        'No visible difference in the next ' +
        Math.min(tape.ticks - entry.tick + 1, 101) +
        ' ticks.';
    seek(drift < 0 ? entry.tick : drift);
  }
  function check() {
    const current = api.state();
    const verified = views(watch(tape)(tape.ticks));
    label(
      'film-state',
      current.tick > tape.ticks
        ? 'First six minutes only.'
        : same(verified, current.boards)
          ? 'Both final boards match the server. Omit a tick to compare.'
          : 'Replay differs from the final server picture. Check inputs and timing.',
    );
  }
  function begin() {
    if (!tape || !loaded) return;
    exact = watch(tape);
    if (typeof exact !== 'function') {
      api.tell('Finish watch in src/record.js to replay.');
      return;
    }
    reviewing = true;
    controls.hidden = false;
    replay.hidden = true;
    el('frame').max = tape.ticks;
    el('edit').replaceChildren(new Option('Nothing', '-1'));
    const options = document.createDocumentFragment();
    tape.actions.forEach((entry, i) => {
      if (entry.keys.some(Boolean))
        options.append(new Option('#' + entry.tick + ' · ' + describe(entry), String(i)));
    });
    el('edit').append(options);
    tick = 0;
    fault();
  }
  function done() {
    stop();
    controls.hidden = true;
    reviewing = false;
    replay.disabled = false;
    replay.textContent = 'Replay match';
    replay.hidden = api.state().replay == null;
  }
  replay.onclick = () => {
    if (loaded) {
      begin();
      return;
    }
    if (api.send({ kind: 'replay', number: api.state().round })) {
      replay.disabled = true;
      replay.textContent = 'Loading inputs…';
    }
  };
  on('play-film', () => {
    if (playing) {
      stop();
      return;
    }
    if (tick >= tape.ticks) seek(0);
    playing = true;
    then = performance.now();
    cursor = tick;
    label('play-film', 'Pause');
  });
  on('forward', () => seek(tick + 1));
  on('rewind', () => seek(tick - 1));
  on('switch-view', () => {
    player = 1 - player;
    show(tick);
  });
  on('mismatch', () => seek(drift));
  on('back-result', () => {
    done();
    api.present(api.state());
  });
  el('frame').oninput = () => seek(Number(el('frame').value));
  el('edit').onchange = fault;
  ui.paint = (now) => {
    if (!playing || !reviewing) return;
    cursor += (Math.max(0, Math.min(150, now - then)) * Number(el('speed').value)) / tickMs;
    then = now;
    if (Math.floor(cursor) !== tick) show(Math.floor(cursor));
    if (tick >= tape.ticks) stop();
  };
  return {
    view(data) {
      if (data.replay == null) {
        if (reviewing || tape) done();
        tape = null;
        loaded = false;
        replay.hidden = true;
      } else if (reviewing) show(tick);
      else replay.hidden = false;
    },
    packet(data) {
      if (data.kind !== 'film' && data.kind !== 'actions') return false;
      const state = api.state();
      if (state.phase !== 'result' || state.round !== data.number) return true;
      if (data.kind === 'film') {
        tape = { seed: data.seed, rule: data.rule, ticks: data.ticks, actions: [] };
        expected = data.total;
      } else if (tape) tape.actions.push(...data.actions);
      if (tape && tape.actions.length === expected) {
        loaded = true;
        begin();
      }
      return true;
    },
  };
}
