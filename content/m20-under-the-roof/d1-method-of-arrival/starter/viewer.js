import { drawAvatar } from '@blockfall/art';
import { pieceCells } from './engine/pieces.js';
import { COLORS } from './engine/config.js';
import { dropDistance } from './engine/collision.js';
import { timeline } from './replay.js';
import './arena.css';

const $ = (id) => document.getElementById(id);
const keys = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowDown: 'down',
  ArrowUp: 'cw',
  x: 'cw',
  z: 'ccw',
  a: 'half',
  c: 'hold',
  ' ': 'drop',
};
const labels = {
  left: '←',
  right: '→',
  down: '↓',
  cw: '↻',
  ccw: '↺',
  half: '180°',
  hold: 'Hold',
  drop: 'Drop',
};
function compact(inputs) {
  const tokens = [];
  for (let i = 0; i < inputs.length;) {
    let end = i + 1;
    while (end < inputs.length && inputs[end] === inputs[i]) end++;
    tokens.push((labels[inputs[i]] ?? inputs[i]) + (end > i + 1 ? ' ×' + (end - i) : ''));
    i = end;
  }
  return tokens.join('  ');
}
export function paint(canvas, view) {
  const scale = 48;
  const ctx = canvas.getContext('2d');
  const base = ctx.createLinearGradient(0, 0, 0, 960);
  base.addColorStop(0, '#17284a');
  base.addColorStop(0.7, '#0e1a31');
  base.addColorStop(1, '#132746');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 480, 960);
  function tile(x, y, colour, lit = false) {
    if (y < 0 || x < 0 || x >= 10 || y >= 20) return;
    const a = x * scale + 1,
      b = y * scale + 1;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.roundRect(a, b, 46, 46, 6);
    ctx.fill();
    ctx.fillStyle = '#101e384c';
    ctx.fillRect(a + 1, b + 37, 44, 7);
    ctx.fillStyle = '#ffffff62';
    ctx.fillRect(a + 5, b + 3, 36, 4);
    if (lit) {
      ctx.strokeStyle = '#f5fcff';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
  view.grid.forEach((row, y) =>
    row.forEach((color, x) => {
      ctx.strokeStyle = '#c5d6ff0e';
      ctx.lineWidth = 2;
      ctx.strokeRect(48 * x, 48 * y, 48, 48);
      if (color) tile(x, y, color);
    }),
  );
  if (view.piece) {
    const distance = dropDistance(view.grid, view.piece);
    if (distance)
      for (const { row, col } of pieceCells(view.piece)) {
        ctx.strokeStyle = view.piece.color;
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.72;
        ctx.strokeRect(col * 48 + 5, (row + distance) * 48 + 5, 38, 38);
        ctx.globalAlpha = 1;
      }
    for (const { row, col } of pieceCells(view.piece)) tile(col, row, view.piece.color, true);
  }
}
function list(select, labels) {
  select.replaceChildren(...labels.map((text, index) => new Option(text, index)));
}
export function table({ face = 'master', scenes, range, plan, test }) {
  $('root').innerHTML = `
    <nav>
      <select id="scene" aria-label="Position"></select>
      <button id="reset">Reset</button><button id="hand" aria-pressed="false">My turn</button>
      <select id="choices" aria-label="Route"></select>
    </nav>
    <label id="slider" hidden><span></span><input type="range" id="limit"><output id="n"></output></label>
    <div id="board">
      <canvas id="well" role="img" width="480" height="960"></canvas>
      <aside>
        <canvas id="mask" aria-hidden="true" width="320" height="320"></canvas>
        <div id="why"></div><div id="info"></div><div id="action"></div>
      </aside>
    </div>
    <div class="ar-buttons">
      <button id="back" aria-label="Previous input">‹</button>
      <button id="play">Play</button>
      <button id="next" aria-label="Next input">›</button>
      <input id="time" aria-label="Input number" min="0" type="range">
      <span id="progress"></span>
    </div>
    <div id="try" hidden></div>
    <div id="status" role="status"></div>
    <label id="edit"><input type="checkbox" id="edit-mode"> Edit starting cells</label>`;
  const bar = $('scene'),
    route = $('choices');
  list(
    bar,
    scenes.map((s) => s.label),
  );
  if (test) {
    const run = document.createElement('button');
    run.textContent = 'Measure';
    run.title = 'Measure the current starting position';
    run.onclick = async () => {
      pause();
      run.disabled = true;
      const source = view;
      $('status').textContent = 'Timing both searches…';
      try {
        const label = await test(structuredClone(source));
        if (view === source) $('status').textContent = label;
      } finally {
        run.disabled = false;
      }
    };
    route.before(run);
  }
  let view,
    output,
    manual = false,
    record = [],
    frames = [],
    at = 0,
    timer,
    choice;
  if (range) {
    $('slider').hidden = false;
    $('slider').firstElementChild.textContent = range.label;
    Object.assign($('limit'), {
      min: range.min ?? 0,
      max: range.max,
      step: range.step ?? 1,
      value: range.value,
    });
    $('n').value = $('limit').value;
    $('limit').oninput = () => {
      $('n').value = $('limit').value;
      refresh();
    };
  }
  function pause() {
    clearInterval(timer);
    timer = null;
    $('play').textContent = at === frames.length - 1 ? 'Replay' : 'Play';
  }
  function seek(i) {
    at = Math.max(0, Math.min(frames.length - 1, i));
    const f = frames[at];
    const current = f.view;
    const pose = current.piece;
    const rows = current.grid.filter((row) => row.some(Boolean)).length;
    paint($('well'), current);
    const mood = f.error
      ? 'stun'
      : f.perfect || frames[at + 1]?.perfect
        ? 'bliss'
        : f.spin && f.spin !== 'none'
          ? 'smug'
          : f.rows
            ? 'hype'
            : 'focus';
    drawAvatar(
      $('mask').getContext('2d'),
      choice?.face ?? face,
      { mood, since: 0 },
      0.32,
      -1,
      true,
    );
    const details = f.error
      ? f.input
      : f.rows !== undefined
        ? !manual &&
          choice?.headline?.includes(f.spin + ' spin') &&
          choice?.headline?.includes(f.rows + ' line')
          ? (f.input === 'drop' ? 'Lock here' : 'Cleared') +
            ' · ' +
            (at > 0 && frames[at - 1].kicked ? 'Kicked' : 'Turn finished')
          : [
              f.input === 'drop' ? 'Drop' : 'Lock',
              f.spin === 'none' ? 'No spin' : f.spin + ' spin',
              f.rows + (f.rows === 1 ? ' line' : ' lines'),
              f.perfect ? 'Perfect clear' : '',
            ]
              .filter(Boolean)
              .join(' · ')
        : [f.input, f.turned ? 'Turned' : '', f.kicked ? 'Kick' : ''].filter(Boolean).join(' · ');
    $('why').textContent = manual ? 'Your route' : (choice?.headline ?? 'No route yet');
    $('info').textContent = [
      manual ? '' : choice?.info,
      pose ? 'Row ' + pose.row + ' · Col ' + pose.col : rows + ' occupied rows',
      'Hold ' + (current.hold ?? '—') + ' · Next ' + (current.next.slice(0, 6).join('') || '—'),
    ]
      .filter(Boolean)
      .join('\n');
    $('action').textContent = details;
    $('well').setAttribute(
      'aria-label',
      [pose ? pose.type : 'Board', $('info').textContent, details].join('. '),
    );
    $('progress').textContent = at + '/' + (frames.length - 1);
    $('time').value = at;
    $('back').disabled = at <= 0;
    $('next').disabled = at === frames.length - 1;
    $('play').disabled = frames.length < 2;
    if (at === frames.length - 1 || !timer) pause();
    $('status').textContent = manual
      ? compact(record) || 'Try the buttons or use arrows, X, Z, A, C and Space.'
      : (choice?.note ?? output.note ?? compact(choice?.moves ?? []));
  }
  function load() {
    pause();
    choice = output.routes[Number(route.value)];
    frames = timeline(view, manual ? record : (choice?.moves ?? []));
    $('time').parentElement.hidden = frames.length < 2;
    $('time').max = frames.length - 1;
    seek(manual ? frames.length - 1 : Math.max(0, frames.length - 2));
  }
  function refresh() {
    manual = false;
    record = [];
    sync();
    output = plan(structuredClone(view), Number($('limit').value), scenes[Number(bar.value)]);
    list(
      route,
      output.routes.map((c) => c.label),
    );
    route.hidden = output.routes.length < 2;
    load();
  }
  function reset() {
    view = structuredClone(scenes[Number(bar.value)].view);
    $('edit-mode').checked = false;
    refresh();
  }
  function sync() {
    $('hand').setAttribute('aria-pressed', String(manual));
    $('hand').textContent = manual ? 'Bot route' : 'My turn';
    $('try').hidden = !manual;
    route.disabled = manual;
  }
  function enter(input) {
    if (!manual) return;
    if (input === 'undo') record.pop();
    else {
      const commands = record.concat(input);
      const trial = timeline(view, commands);
      if (trial.at(-1).error) {
        $('status').textContent = trial.at(-1).input;
        return;
      }
      if (record.length >= 200) {
        $('status').textContent = 'End of rehearsal. Reset to try another route.';
        return;
      }
      record = commands;
    }
    load();
  }
  $('hand').onclick = () => {
    manual = !manual;
    sync();
    load();
  };
  bar.onchange = reset;
  route.onchange = load;
  $('reset').onclick = reset;
  $('back').onclick = () => {
    pause();
    seek(at - 1);
  };
  $('next').onclick = () => {
    pause();
    seek(at + 1);
  };
  $('time').oninput = () => {
    pause();
    seek(Number($('time').value));
  };
  $('play').onclick = () => {
    if (timer) return pause();
    if (at >= frames.length - 2) seek(0);
    timer = setInterval(() => seek(at + 1), 150);
    $('play').textContent = 'Pause';
  };
  for (const [input, label] of Object.entries({ ...labels, undo: 'Undo' })) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.title = input;
    button.onclick = () => {
      button.blur();
      enter(input);
    };
    $('try').append(button);
  }
  window.addEventListener('keydown', (e) => {
    if (!manual || e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('select,input')) return;
    const key = e.key === 'Backspace' ? 'undo' : keys[e.key];
    if (key) {
      e.preventDefault();
      enter(key);
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  $('well').onclick = (e) => {
    if (!$('edit-mode').checked) return;
    const box = $('well').getBoundingClientRect();
    const r = Math.floor(((e.clientY - box.top) * 20) / box.height);
    const c = Math.floor(((e.clientX - box.left) * 10) / box.width);
    if (r < 0 || r >= 20 || c < 0 || c >= 10) return;
    const row = view.grid[r];
    if (
      !row[c] &&
      (!row.some((value, i) => !value && i !== c) ||
        pieceCells(view.piece).some((p) => p.row === r && p.col === c))
    )
      return;
    row[c] = row[c] ? null : COLORS.J;
    refresh();
  };
  reset();
}
