import { boardFrom } from './cpu/scenarios.js';
import { createPiece } from './engine/pieces.js';
import { straightDrops } from './cpu/straight.js';
import { TYPES } from './engine/random.js';
import './projection.css';

const $ = (id) => document.getElementById(id);
const positions = [
  ['Twin gap', ['######....', '######....']],
  ['Low ceiling', ['..#####...', '..#####...', '..#####...']],
  ['Two shafts', ['##.##.####', '##.##.####']],
  ['Empty', []],
];
const next = [...'IJLSTOZ'];
export function openArena(step, p) {
  const projected = step === 21;
  const root = $('root');
  root.className = 'projection';
  root.innerHTML = `<nav>
      <select id="case" aria-label="Starting board">${positions.map(([label], i) => '<option value="' + i + '">' + label + '</option>').join('')}</select>
      <select id="shape" aria-label="Piece">${TYPES.map((type) => '<option>' + type + '</option>').join('')}</select>
      <button id="reset">Reset</button></nav>
      <label>Ceiling <input id="limit" aria-label="Ceiling height" type="range" min="3" max="8" value="4"><b id="cap"></b></label>
      <div id="states"></div>
      <div class="tools"><button id="back" aria-label="Previous pose">‹</button><input id="turn" aria-label="Placement number" type="range" min="1">
        <button id="forward" aria-label="Next pose">›</button><b id="n"></b></div>
      <div class="tools"><button id="apply">${projected ? 'Choose branch' : 'Apply drop'}</button><button id="undo">Undo</button></div>
      <output id="forecast" aria-live="polite"></output><small>Column zero is on the left. Row zero is on the floor. Read decimal masks beside their rows.</small>`;
  $('shape').value = 'O';
  let grid,
    state,
    trail = [],
    choices = [];
  function diagram(label, rows, cap, heat) {
    const panel = document.createElement('div');
    const head = document.createElement('strong');
    head.textContent = label;
    panel.append(head);
    for (let y = cap - 1; y >= 0; y--) {
      const line = document.createElement('div');
      const value = rows?.[y] ?? 0;
      const mask = document.createElement('span');
      mask.textContent = value;
      for (let i = 0; i < 10; i++) {
        const cell = document.createElement('i');
        if (value & (1 << i)) cell.className = heat ? 'hit' : 'full';
        line.append(cell);
      }
      line.append(mask);
      panel.append(line);
    }
    return panel;
  }
  function show() {
    const cap = Number($('limit').value);
    const at = Number($('turn').value) - 1;
    const choice = choices[at];
    const after = choice?.rows;
    $('n').textContent = choices.length ? at + 1 + ' / ' + choices.length : '0 / 0';
    $('cap').textContent = cap;
    $('back').disabled = !at;
    $('forward').disabled = at >= choices.length - 1;
    $('turn').disabled = choices.length < 2;
    $('apply').disabled = !after;
    $('undo').disabled = !trail.length;
    $('states').replaceChildren(
      diagram('Before', state?.rows, cap, false),
      diagram(after ? 'After' : 'No fit', after, cap, true),
    );
    let text = !choices.length
      ? 'No placements yet.'
      : !choice
        ? 'The piece would cross the ceiling.'
        : choice.cleared + ' cleared';
    if (projected && choice) {
      text +=
        ' · hold ' + (choice.hold || '–') + ' · next ' + (next.slice(choice.index).join('') || '–');
    }
    if (projected && trail.length) text += ' · ' + trail.length + ' chosen';
    if (projected && cap === 0) text = 'Box emptied. Undo to inspect the last choice.';
    $('forecast').textContent = text;
  }
  function rebuild() {
    const cap = Number($('limit').value);
    if (!projected) {
      choices = p.patterns
        .patterns($('shape').value)
        .map((pose) => p.patterns.drop(state.rows, pose, cap));
    } else if (!trail.length) {
      const view = { grid, piece: createPiece($('shape').value), hold: null, canHold: true, next };
      choices = p.offers
        .offers(view, straightDrops)
        .map((m) => {
          const start = p.future.rootState(view, m);
          if (!start) return null;
          return { ...start, cleared: m.cleared };
        })
        .filter((s) => s && s.rows?.length + s.cleared <= cap);
    } else choices = p.future.children(state, next, cap) ?? [];
    $('turn').max = Math.max(1, choices.length);
    $('turn').value = 1;
    show();
  }
  function reset() {
    grid = boardFrom(positions[Number($('case').value)][1]);
    state = { rows: p.patterns.pack(grid) ?? [], hold: null, index: 0 };
    if (projected && trail.length) $('limit').value = trail[0].before;
    trail = [];
    $('limit').min = 3;
    $('limit').disabled = false;
    $('shape').disabled = false;
    rebuild();
  }
  $('apply').onclick = () => {
    const next = choices[Number($('turn').value) - 1];
    if (!next) return;
    const before = Number($('limit').value);
    trail.push({ state, before });
    state = next;
    if (projected) {
      $('shape').disabled = $('limit').disabled = true;
      $('limit').min = 0;
      $('limit').value = Math.max(0, before - next.cleared);
    }
    rebuild();
  };
  $('undo').onclick = () => {
    const item = trail.pop();
    if (!item) return;
    state = item.state;
    $('limit').value = item.before;
    if (!trail.length) {
      $('shape').disabled = $('limit').disabled = false;
      $('limit').min = 3;
    }
    rebuild();
  };
  $('reset').onclick = reset;
  $('turn').oninput = show;
  $('back').onclick = () => {
    $('turn').stepDown();
    show();
  };
  $('forward').onclick = () => {
    $('turn').stepUp();
    show();
  };
  $('case').onchange = reset;
  $('limit').oninput = reset;
  $('shape').onchange = () => (projected ? reset() : rebuild());
  reset();
}
