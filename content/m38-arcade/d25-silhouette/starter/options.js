import { $, keyHelp } from './src/desk.js';
import { cells, panel } from './src/card.js';
import { GARBAGE } from './rivals/counter.js';

const settingNames = {
  scene: ['Environment', { valley: 'Valley', auto: 'Deep water', canvas: 'Deep water · 2D' }],
  skin: ['Pieces', { tiles: 'Crystal', film: 'Bubbles' }],
  board: ['Well', { night: 'Midnight', violet: 'Violet', ink: 'Ink' }],
  guide: ['Landing guide', { outline: 'Outline', cells: 'Cells', off: 'Off' }],
  garbage: ['Garbage', { stripes: 'Stripes', bolts: 'Rivets', plain: 'Plain' }],
};
const lights = { night: '#081123ef', violet: '#190d31eb', ink: '#02040b' };
const names = {
  left: 'Left',
  right: 'Right',
  soft: 'Soft drop',
  drop: 'Hard drop',
  clockwise: 'Rotate right',
  counter: 'Rotate left',
  flip: 'Half turn',
  hold: 'Hold',
  zone: 'Zone',
};
function keyName(key) {
  return (
    { ' ': 'Space', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' }[key] ??
    key.toUpperCase()
  );
}

export function customise(prefs, sight, bindings) {
  function landing(ctx, marks, pitch, color) {
    if (prefs.guide === 'off') return;
    ctx.save();
    if (prefs.guide === 'cells') {
      for (const { col, row } of marks)
        panel(
          ctx,
          col * pitch + 2,
          row * pitch + 2,
          pitch - 4,
          pitch - 4,
          color + '24',
          color + 'b9',
          4,
        );
    } else {
      ctx.fillStyle = color + '1c';
      for (const { col, row } of marks) ctx.fillRect(col * pitch, row * pitch, pitch, pitch);
      const lines = sight.outline(marks);
      ctx.lineCap = 'round';
      ctx.strokeStyle = color + 'e4';
      ctx.lineWidth = Math.max(1.8, pitch * 0.085);
      sight.draw(ctx, lines, pitch);
    }
    ctx.restore();
  }
  function obstacles(ctx, grid, pitch) {
    if (prefs.garbage === 'plain') return;
    ctx.save();
    ctx.scale(pitch, pitch);
    ctx.lineWidth = 0.085;
    ctx.lineCap = 'round';
    for (const { col, row } of sight.studs(grid, GARBAGE)) {
      ctx.save();
      ctx.translate(col, row);
      ctx.fillStyle = '#131d38a8';
      ctx.strokeStyle = '#dbe6ffad';
      if (prefs.garbage === 'bolts') {
        ctx.beginPath();
        ctx.arc(0.5, 0.5, 0.165, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(0.22, 0.59);
        ctx.lineTo(0.47, 0.32);
        ctx.moveTo(0.51, 0.69);
        ctx.lineTo(0.76, 0.42);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function sample() {
    const ctx = $('swatch').getContext('2d');
    const palette = { T: '#b48cff', I: '#44d2ff', O: '#ffd46b', G: GARBAGE, L: '#ff9a59' };
    const rows = [
      '..........',
      '....TTT...',
      '.....T....',
      '..........',
      '..........',
      '..OO......',
      'L.OO......',
      'LLL.IIII..',
      'GGGGG.GGGG',
      'GGGGGGGG.G',
    ];
    const board = rows.map((s) => s.split('').map((k) => palette[k] ?? null));
    const marks = [
      { col: 4, row: 5 },
      { col: 5, row: 5 },
      { col: 6, row: 5 },
      { col: 5, row: 6 },
    ];
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 300, 300);
    ctx.fillStyle = lights[prefs.board];
    ctx.fillRect(0, 0, 300, 300);
    ctx.fillStyle = '#b0c4fb17';
    for (let i = 1; i < 10; i++) {
      ctx.fillRect(0, i * 30, 300, 1);
      ctx.fillRect(i * 30, 0, 1, 300);
    }
    cells(ctx, board, 30, prefs.skin === 'film');
    obstacles(ctx, board, 30);
    landing(ctx, marks, 30, palette.T);
  }
  function options(root, save, refresh) {
    const dialog = document.createElement('dialog');
    dialog.id = 'wardrobe';
    const rows = Object.entries(settingNames)
      .map(
        ([key, [title, items]]) =>
          '<label>' +
          title +
          '<select id="look-' +
          key +
          '">' +
          Object.entries(items)
            .map(([value, label]) => '<option value="' + value + '">' + label + '</option>')
            .join('') +
          '</select></label>',
      )
      .join('');
    dialog.innerHTML = `
      <header><strong>Options</strong><button class="primary" id="finish-options">Done</button></header>
      ${bindings ? '<div class="categories"><button id="appearance" aria-pressed="true">Appearance</button><button id="controls" aria-pressed="false">Controls</button></div>' : ''}
      <section id="appearance-body">
        <canvas id="swatch" aria-label="Piece, guide and garbage preview" role="img" width="600" height="600"></canvas>
        <div>${rows}
          <label>Sound effects <input type="checkbox" id="look-sound"></label>
          <label>Reduce motion <input type="checkbox" id="look-still"></label>
        </div>
      </section>
      <section id="control-body" hidden>
        <div id="layout"></div>
        <p id="key-tip" role="status"></p>
        <button id="revert-keys">Default keys</button>
      </section>`;
    root.append(dialog);
    let listening = '';
    function listKeys() {
      if (!bindings) return;
      for (const name of Object.keys(names)) {
        const button = $('bind-' + name);
        button.textContent = listening === name ? 'Press a key' : keyName(prefs.layout[name]);
        button.setAttribute('aria-pressed', String(listening === name));
      }
      $('key-tip').textContent = listening
        ? 'Press a letter, an arrow or Space. Esc cancels.'
        : 'Choose a binding. If the key is taken the two actions will swap. P pauses and R restarts.';
    }
    function tab(showKeys) {
      if (!bindings) return;
      listening = '';
      listKeys();
      $('controls').setAttribute('aria-pressed', String(showKeys));
      $('appearance').setAttribute('aria-pressed', String(!showKeys));
      $('appearance-body').hidden = showKeys;
      $('control-body').hidden = !showKeys;
    }
    if (bindings) {
      $('layout').innerHTML = Object.entries(names)
        .map(([id, label]) => '<label>' + label + '<button id="bind-' + id + '"></button></label>')
        .join('');
      for (const k of Object.keys(names))
        $('bind-' + k).onclick = () => {
          listening = k;
          listKeys();
        };
      $('appearance').onclick = () => tab(false);
      $('controls').onclick = () => tab(true);
      $('revert-keys').onclick = () => {
        prefs.layout = { ...bindings.defaults };
        listening = '';
        listKeys();
        save();
      };
      dialog.addEventListener('keydown', (e) => {
        if (!listening || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        if (e.key === 'Tab') {
          listening = '';
          listKeys();
          return;
        }
        e.preventDefault();
        if (e.repeat) return;
        const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        if (key === 'Escape') {
          listening = '';
          listKeys();
          return;
        }
        if (!bindings.available(key)) {
          $('key-tip').textContent = 'Use a letter except P or R, an arrow or Space.';
          return;
        }
        prefs.layout = bindings.assign(prefs.layout, listening, key);
        listening = '';
        listKeys();
        save();
      });
    }
    $('options').onclick = () => {
      tab(false);
      sample();
      dialog.showModal();
    };
    $('finish-options').onclick = () => dialog.close();
    for (const k of [...Object.keys(settingNames), 'sound', 'still']) {
      const field = $('look-' + k);
      const attr = field.type === 'checkbox' ? 'checked' : 'value';
      field[attr] = prefs[k];
      field.onchange = () => {
        prefs[k] = field[attr];
        sample();
        save();
        refresh();
      };
    }
  }
  function screen() {
    const look = { landing, obstacles, well: lights[prefs.board] };
    const keys = prefs.layout;
    if (!bindings) return { look, keys: keyHelp, zone: 'V' };
    const signal = (key) => keyName(keys[key]);
    return {
      look,
      keys: Object.keys(names)
        .map((k) => names[k] + ' ' + signal(k))
        .join(' · '),
      hint: signal('drop') + ' to drop · ' + signal('hold') + ' to hold',
      zone: signal('zone'),
      translate: (key) => bindings.translate(keys, key),
    };
  }
  return { options, screen };
}
