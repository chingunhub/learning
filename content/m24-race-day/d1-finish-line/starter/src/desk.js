// Browser controls for the labs. The game receives key down and key up
// events from either a keyboard or the touch strip. No key repeats from the OS.
import { ocean } from '../studio/ocean.js';
import { valley } from './valley.js';
import { speaker } from './show.js';
import './desk.css';

export const $ = (id) => document.getElementById(id);
export const names = {
  master: 'Master',
  perfect: 'Perfect',
  speed: 'Speed Demon',
  counter: 'Counter',
  wide: '4-Wide',
  stacker: 'Stacker',
  adaptive: 'Adaptive',
};
export const keyHelp =
  '← → move · ↓ soft drop · Space hard drop · ↑ or X clockwise · Z counterclockwise · A half turn · C or Shift hold';
export const seed = () => Math.max(1, Math.min(999999, Math.trunc(Number($('seed').value)) || 1));

export function desk(
  {
    nav = '',
    boards = '<canvas class="card" id="board" role="img"></canvas>',
    options = '',
    help = '',
    strip = '',
    extra = '',
    online = false,
    training = false,
  },
  arcade,
) {
  // Optional room lifetime and control layout from the final menu chapter.
  // Each earlier lab owns the whole window and can run on its own.
  const life = arcade?.life;
  const listen = life ? life.listen : (target, type, fn) => target.addEventListener(type, fn);
  function frame(draw) {
    if (life) {
      life.frame(draw);
      return;
    }
    function tick(time) {
      draw(time);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  $('root').className = 'night';
  $('root').innerHTML = `
    <canvas id="valley" aria-hidden="true"></canvas>
    <div id="desk">
      <nav>${arcade ? '<button id="return-menu"></button>' : ''}${nav}${online ? '' : '<button id="pause">Start</button><button id="reset">Reset</button>'}
        <button id="setup">Setup</button>
      </nav>
      <main id="stage" tabindex="0">${boards}</main>
      <div id="strip">
        <button data-input="c" aria-label="Hold">C</button>
        <button data-input="ArrowLeft" aria-label="Move left">←</button>
        <button data-input="ArrowRight" aria-label="Move right">→</button>
        <button data-input="ArrowDown" aria-label="Soft drop">↓</button>
        <button data-input="z" aria-label="Rotate left">↶</button>
        <button data-input="ArrowUp" aria-label="Rotate right">↷</button>
        <button id="drop" data-input=" ">Drop</button>${strip}
      </div>
      ${extra}
      <output id="notice"></output>
    </div>
    <dialog id="settings">
      <form method="dialog">
        <header><strong>Setup</strong><button value="done">Done</button></header>
        <div class="rows">
          ${online ? '' : '<label>Piece seed<input id="seed" value="4" type="number" min="1" max="999999" step="1" required></label>'}
          ${options}
          <label>Environment<select id="scene">
            <option value="valley">Valley</option>
            <option value="auto">Deep water</option>
            <option value="canvas">Deep water · 2D</option>
          </select></label>
          <label>Piece skin<select id="skin"><option value="tiles">Crystal</option><option value="film">Bubbles</option></select></label>
          <label>Sound effects<input id="sound" type="checkbox" checked></label>
          <label>Reduce motion<input id="still" type="checkbox" ${reduced.matches ? 'checked' : ''}></label>
        </div>
        <p>${training ? 'Space locks the current piece. R resets the example.' : (arcade?.keys ?? keyHelp)}${online || training ? '' : ' · P pause · R reset'}</p>
        ${help ? '<p>' + (arcade ? help.replace(/\bV\b/g, arcade.zone) : help) + '</p>' : ''}
      </form>
    </dialog>`;
  const mountains = valley($('valley'));
  let sea = null;
  let lastFrame = [0, 0, reduced.matches];
  function sky(time, heat, still) {
    lastFrame = [time, heat, still];
    if (sea) sea.draw(...lastFrame);
    else mountains(...lastFrame);
  }
  $('scene').onchange = () => {
    sea?.dispose();
    const choice = $('scene').value;
    sea = choice === 'valley' ? null : ocean($('root'), { useCanvas: choice === 'canvas' });
    $('valley').hidden = !!sea;
    sky(...lastFrame);
  };
  const sound = speaker();
  const focus = () => $('stage').focus({ preventScroll: true });
  const enable = () => sound.enable($('sound').checked);
  const prefs = () => ({
    ...arcade?.look,
    soap: $('skin').value === 'film',
    still: $('still').checked,
  });
  const notice = (s) => {
    if ($('notice').textContent !== s) $('notice').textContent = s;
  };
  const pressed = new Set();
  const controller = { frame, sound, sky, enable, focus, prefs, notice };
  function send(key, down) {
    if (down) {
      if (pressed.has(key)) return;
      enable();
      pressed.add(key);
      controller.press?.(key);
    } else if (pressed.delete(key)) controller.release?.(key);
  }
  function release() {
    for (const key of pressed) send(key, false);
    controller.blur?.();
  }
  const settings = $('settings');
  $('setup').onclick = () => {
    release();
    controller.setup?.();
    settings.showModal();
  };
  settings.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    settings.close();
    focus();
  });
  settings.addEventListener('close', () => {
    enable();
    controller.done?.();
    focus();
  });
  $('sound').onchange = enable;
  for (const b of document.querySelectorAll('[data-input]')) {
    const key = b.dataset.input;
    b.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      focus();
      b.setPointerCapture(e.pointerId);
      b.classList.add('held');
      send(key, true);
    });
    const up = () => {
      b.classList.remove('held');
      send(key, false);
    };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = up;
    b.addEventListener('click', (e) => {
      if (e.detail === 0) {
        focus();
        send(key, true);
        send(key, false);
      }
    });
    b.oncontextmenu = (e) => e.preventDefault();
  }

  const normal = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
  const valid = new Set([
    'ArrowLeft',
    'ArrowRight',
    'ArrowUp',
    'ArrowDown',
    'Shift',
    ' ',
    'a',
    'c',
    'x',
    'z',
    'v',
  ]);
  const physical = (e) => (arcade?.translate ? arcade.translate(normal(e)) : normal(e));
  listen(window, 'keydown', (e) => {
    if (
      settings.open ||
      e.target.closest?.('dialog[open]') ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      e.target.closest?.('input,select,textarea,[contenteditable]')
    )
      return;
    const key = physical(e);
    if (e.target.closest?.('button') && (normal(e) === ' ' || normal(e) === 'Enter')) return;
    if (valid.has(key)) {
      e.preventDefault();
      if (!e.repeat) send(key, true);
    } else if (!online && ['r', 'p', 'Escape', 'Enter'].includes(normal(e))) {
      e.preventDefault();
      if (!e.repeat) $(normal(e) === 'r' ? 'reset' : 'pause').click();
    }
  });
  listen(window, 'keyup', (e) => send(physical(e), false));
  listen(window, 'blur', release);
  listen(document, 'visibilitychange', () => {
    if (document.hidden) {
      release();
      controller.hidden?.();
    }
  });
  if (life) {
    life.own(() => sea?.dispose());
    life.own(() => sound.close());
    life.own(() => controller.close?.());
  } else
    window.addEventListener('pagehide', (e) => {
      if (!e.persisted) sea?.dispose();
      sound.close();
      controller.close?.();
    });
  if (arcade) arcade.install(controller);
  return controller;
}
