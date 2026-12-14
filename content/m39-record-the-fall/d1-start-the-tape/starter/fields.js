import { pieceCells, SHAPES } from './engine/pieces.js';
import { dropDistance } from './engine/collision.js';
import { finished, HEIGHT, WIDTH } from './src/rules.js';

import { COLORS as ink } from './engine/config.js';
const color = (type) => ink[type] || '#7893af';

function block(ctx, x, y, side, tint, outline = false) {
  const s = side - 1.5;
  ctx.save();
  ctx.translate(x + 0.75, y + 0.75);
  ctx.beginPath();
  ctx.roundRect(0, 0, s, s, s * 0.14);
  ctx.fillStyle = tint;
  ctx.globalAlpha = outline ? 0.14 : 1;
  ctx.fill();
  ctx.globalAlpha = 1;
  if (outline) {
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = tint;
    ctx.stroke();
  } else {
    ctx.clip();
    const wash = ctx.createLinearGradient(0, 0, s * 0.5, s);
    wash.addColorStop(0, '#ffffff40');
    wash.addColorStop(0.44, '#ffffff00');
    wash.addColorStop(1, '#07223935');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#ffffff61';
    ctx.fillRect(3, 1, s - 6, 1.5);
    ctx.fillStyle = '#0012322e';
    ctx.fillRect(0, s - 3.5, s, 4);
  }
  ctx.restore();
}

export function drawWell(canvas, world, compare, ghost = false) {
  const { grid, piece } = world.game;
  const unit = 44,
    w = grid[0].length * unit,
    h = grid.length * unit;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d');
  const wash = ctx.createLinearGradient(0, 0, 0, h);
  wash.addColorStop(0, ghost ? '#181633' : '#0c2130');
  wash.addColorStop(0.45, '#080f1a');
  wash.addColorStop(1, '#111c2f');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, w, h);
  for (let r = 0; r < grid.length; r++) {
    const y = r * unit;
    ctx.fillStyle = r % 5 === 0 ? '#aecbff24' : '#aecbff11';
    ctx.fillRect(0, y, w, 1.8);
    for (let c = 0; c < grid[r].length; c++) {
      const cell = grid[r][c];
      const x = c * unit;
      if (!r) {
        ctx.fillStyle = c === 5 ? '#aecbff21' : '#aecbff11';
        ctx.fillRect(x, 0, 1.8, h);
      }
      if (cell) block(ctx, x, y, unit, cell === '#7194b2' ? '#6787a3' : cell);
      if (compare && compare.game.grid[r][c] !== cell) {
        ctx.strokeStyle = '#ffbc66';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 2, y + 2, unit - 4, unit - 4);
      }
    }
  }
  if (!finished(world)) {
    const distance = dropDistance(grid, piece);
    const tint = ghost ? '#c6acff' : color(piece.type);
    const cells = pieceCells(piece);
    if (distance) {
      for (const cell of cells) block(ctx, cell.col * unit, (cell.row + distance) * unit, unit, tint, true);
    }
    for (const cell of cells) block(ctx, cell.col * unit, cell.row * unit, unit, tint);
  }
}

export function drawQueue(canvas, types) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  canvas.setAttribute('aria-label', types.length ? types.join(' ') : 'Empty');
  for (const [i, type] of types.entries()) {
    const shape = SHAPES[type];
    if (!shape) continue;
    const cell = 18;
    const offset = (84 - cell * shape.length) / 2;
    shape.forEach((row, r) =>
      row.forEach((on, c) => {
        if (on) block(ctx, i * 84 + offset + c * cell, (type === 'I' ? -5 : 4) + r * cell, cell, color(type));
      }),
    );
  }
}

// A fixed-resolution strip gives every input a position, including taps just one frame apart.
export function drawStrip(canvas, tape, comparison, through, frame) {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  const scale = (n) => 12 + ((width - 24) * n) / Math.max(1, through);
  ctx.clearRect(0, 0, width, height);
  for (let i = 0; i <= 50; i++) {
    ctx.fillStyle = i % 5 === 0 ? '#405167' : '#22344a';
    ctx.fillRect(scale((i * through) / 50), 0, 2, i % 5 === 0 ? 12 : 6);
  }
  function lane(track, y, h) {
    ctx.fillStyle = '#27394b';
    ctx.fillRect(12, y + h / 2 - 1, scale(track.frames) - 12, 3);
    for (const event of track.events) {
      const x = scale(event.frame);
      const drop = event.key === 'X';
      ctx.fillStyle = drop ? '#ffca70' : 'CZA'.includes(event.key) ? '#c5a3ff' : '#5ed8ce';
      ctx.fillRect(x - (drop ? 4 : 2), y + (drop ? 0 : h * 0.2), drop ? 8 : 4, drop ? h : h * 0.6);
    }
  }
  lane(tape, 18, comparison ? 29 : 60);
  if (comparison) lane(comparison, 56, 29);
  const x = scale(frame);
  ctx.fillStyle = '#7cd9ff13';
  ctx.fillRect(0, 0, x, height);
  ctx.fillStyle = '#e8f9ff';
  ctx.fillRect(x - 1.8, 0, 4, height);
  ctx.beginPath();
  ctx.moveTo(x - 10, 0);
  ctx.lineTo(x + 10, 0);
  ctx.lineTo(x, 13);
  ctx.fill();
}

// One drag forms one undoable stroke. Keep the original board available until the pointer lifts.
export function mountBrush(container, commit) {
  const cells = [];
  let points = null;
  let current = 0;
  function select(i) {
    cells[current].tabIndex = -1;
    current = i;
    cells[i].tabIndex = 0;
  }
  const address = (i) => [Math.floor(i / WIDTH), i % WIDTH];
  function touch(cell) {
    const index = cells.indexOf(cell);
    if (index < 0 || points.has(index)) return;
    points.add(index);
    cell.classList.add('wet');
  }
  function end(event) {
    if (!points) return;
    const stroke = [...points];
    points = null;
    for (const i of stroke) cells[i].classList.remove('wet');
    if (event.type !== 'pointercancel' && stroke.length) commit(stroke.map(address));
  }
  for (let i = 0; i < WIDTH * HEIGHT; i++) {
    const cell = document.createElement('button');
    cell.tabIndex = i ? -1 : 0;
    cell.type = 'button';
    const [r, c] = address(i);
    cell.setAttribute('aria-label', `Row ${r}, column ${c}`);
    cell.addEventListener('click', (event) => {
      if (event.detail === 0) commit([address(i)]);
    });
    cell.addEventListener('keydown', (event) => {
      const dir = { ArrowUp: -WIDTH, ArrowDown: WIDTH, ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!dir) return;
      event.preventDefault();
      event.stopPropagation();
      const j = i + dir;
      if (cells[j] && (Math.abs(dir) > 1 || Math.floor(j / WIDTH) === r)) {
        select(j);
        cells[j].focus();
      }
    });
    cell.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || !event.isPrimary || points) return;
      event.preventDefault();
      select(i);
      cell.focus({ preventScroll: true });
      container.setPointerCapture(event.pointerId);
      points = new Set();
      touch(cell);
    });
    container.append(cell);
    cells.push(cell);
  }
  container.addEventListener('pointermove', (event) => {
    if (points && event.isPrimary) touch(document.elementFromPoint(event.clientX, event.clientY));
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    container.addEventListener(name, end);
  return (rows) =>
    cells.forEach((cell, i) => {
      const [r, c] = address(i);
      cell.setAttribute('aria-pressed', rows[r][c] === '#' ? 'true' : 'false');
    });
}

// A translucent overlay is a forecast only. It never enters the editable rows or Undo.
export function showLanding(note, height) {
  const container = document.getElementById('cells');
  for (const cell of container.querySelectorAll('.projection')) {
    cell.classList.remove('projection');
    cell.removeAttribute('aria-description');
  }
  if (!note) return '';
  const cells = pieceCells(note);
  let above = 0;
  container.style.setProperty('--piece-color', color(note.type));
  for (const { row, col } of cells) {
    const r = row - (height - HEIGHT);
    if (r < 0) {
      above++;
      continue;
    }
    const target = container.children[r * WIDTH + col];
    target?.classList.add('projection');
    target?.setAttribute('aria-description', note.type + ' landing preview');
  }
  const columns = cells.map((cell) => cell.col);
  const lo = Math.min(...columns),
    hi = Math.max(...columns);
  return (
    note.type +
    (lo === hi ? ' · column ' + lo : ' · columns ' + lo + '–' + hi) +
    (above ? ' · extends above editor' : '')
  );
}
