// The page a drill's live preview runs in. A task's preview.js imports it as '@blockfall/stage'.
// It makes the canvas, keeps it sharp on high-density screens, scales it to fit the pane, and
// gives the preview a few small helpers. Learner code only ever sees `ctx`.

export { createShowcases } from './showcases.js';

const style = document.createElement('style');
style.textContent = `
  * { box-sizing: border-box; }
  html, body { height: 100%; color-scheme: dark; }
  body {
    margin: 0; color: #d2def1; font: 13px/1.45 system-ui, 'Segoe UI', sans-serif;
    background: radial-gradient(ellipse at 55% 15%, #18243a66, transparent 65%), #0b101c;
    scrollbar-width: thin; scrollbar-color: #435471 #0b101c;
  }
  #root { height: 100%; display: flex; flex-direction: column; align-items: center; gap: 9px; padding: 11px; }
  .stage-surface { flex: 0 1 auto; display: grid; place-items: center; container-type: size; }
  .stage-canvas {
    grid-area: 1 / 1; display: block; height: auto; border-radius: 5px;
    outline: 1px solid #43516e88; box-shadow: 0 5px 12px #030b1c3d;
    background: repeating-conic-gradient(#11192a 0% 25%, #0e1523 0% 50%) 0 0 / 20px 20px;
  }
  .stage-overlay { background: transparent; pointer-events: none; outline: none; box-shadow: none; }
  .stage-bar { display: flex; flex-wrap: wrap; gap: 5px; justify-content: center; align-items: center; }
  .stage-bar:empty, .stage-status:empty, .stage-say:empty { display: none; }
  .stage-bar button { font: 500 12px/1.35 system-ui, 'Segoe UI', sans-serif; color: #dce8fb; background: #182437; border: 1px solid #33425f; border-radius: 7px; min-width: 29px; min-height: 29px; padding: 4px 9px; cursor: pointer; }
  .stage-bar button:hover:not(:disabled) { background: #233756; border-color: #5f749c; }
  .stage-bar button:disabled { opacity: .55; cursor: default; }
  .stage-bar button.on, .stage-bar button[aria-pressed=true] { border-color: #65d6cc; background: #13383e; color: #affff3; }
  :focus-visible { outline: 2px solid #fff0ba; outline-offset: 2px; }
  .stage-status, .stage-say { white-space: pre-wrap; overflow-wrap: anywhere; max-width: 100%; }
  .stage-status { font: 12px/1.45 'Cascadia Code', Consolas, ui-monospace, monospace; color: #bdcbe3; text-align: center; }
  .stage-say { max-width: min(390px,100%); padding: 7px 10px; border: 1px solid #4a3e2a; background: #282216; color: #f3dfa0; border-radius: 8px; }
  .stage-say[data-tone="info"] { border-color: #293a56; background: #151e31; color: #c5d4ef; }
  .stage-say[data-tone="ready"] { border-color: #285253; background: #112c33; color: #9eeddb; }
  @media(max-height: 350px) { #root { gap: 5px; padding: 6px; } .stage-bar button { min-height: 24px; padding-block: 2px; } }
  .preview-error { margin: 0; max-width: 100%; box-sizing: border-box; white-space: pre-wrap; color: #ffb4a8; background: #2c1614; border: 1px solid #5a2a25;
    border-radius: 8px; padding: 8px 10px; font: 12px/1.45 'Cascadia Code', Consolas, ui-monospace, monospace; }
`;
document.head.append(style);

/**
 * createStage({ width, height }) → { canvas, ctx, observe, say, status, button, point, onKey }
 *
 *   overlay()            a second context over the same cells for guides. Keeps learner pixels intact.
 *   say(text, tone)      a notice under the canvas ('' clears it): used when learner code isn't ready
 *   status(text)         one line of monospace read-out under the canvas
 *   button(label, fn)    adds a button above the canvas; returns it
 *   point(event)         a mouse event's position in canvas coordinates
 *   onKey(fn)            key presses, with the page's own scrolling switched off for game keys
 */
export function createStage({ width, height, readPixels = false, zoom = 1 }) {
  const root = document.getElementById('root');
  root.replaceChildren();
  const bar = document.createElement('div');
  bar.className = 'stage-bar';
  const canvas = document.createElement('canvas');
  canvas.className = 'stage-canvas';
  const surface = document.createElement('div');
  surface.className = 'stage-surface';
  surface.style.width = `min(100%, ${width * zoom}px)`;
  surface.style.aspectRatio = `${width} / ${height}`;
  surface.style.minHeight = `min(110px, ${height}px, 32vh)`;
  surface.append(canvas);
  const statusEl = document.createElement('div');
  statusEl.className = 'stage-status';
  const sayEl = document.createElement('div');
  sayEl.className = 'stage-say';
  sayEl.setAttribute('role', 'status');
  root.append(bar, surface, statusEl, sayEl);

  // More real pixels than CSS pixels on sharp screens; the scale keeps drawing code in plain units.
  const ratio = Math.min(4, (window.devicePixelRatio || 1) * zoom);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  canvas.style.aspectRatio = `${width} / ${height}`;
  // Fit both dimensions without changing the board's ratio or the pointer coordinate system.
  canvas.style.width = `min(100cqw, ${(100 * width) / height}cqh)`;
  const ctx = canvas.getContext('2d', readPixels ? { willReadFrequently: true } : undefined);
  ctx.scale(ratio, ratio);

  return {
    canvas,
    ctx,
    // Only a Frame lab supplies the clock. In ordinary play this is a no-op.
    observe(read) {
      window.blockfallClock?.observe(read);
    },
    overlay() {
      const layer = canvas.cloneNode(false);
      layer.classList.add('stage-overlay');
      layer.setAttribute('aria-hidden', 'true');
      layer.removeAttribute('tabindex');
      surface.append(layer);
      const ink = layer.getContext('2d');
      ink.scale(ratio, ratio);
      return ink;
    },
    say(text, tone = 'prompt') {
      if (sayEl.dataset.tone !== tone) sayEl.dataset.tone = tone;
      if (sayEl.textContent !== (text ?? '')) sayEl.textContent = text ?? '';
    },
    status(text) {
      if (statusEl.textContent !== (text ?? '')) statusEl.textContent = text ?? '';
    },
    button(label, onClick) {
      const el = document.createElement('button');
      el.textContent = label;
      el.addEventListener('click', () => {
        onClick(el);
        // Give the keyboard back to the page, or Enter and Space would press this button again.
        el.blur();
      });
      bar.append(el);
      return el;
    },
    point(event) {
      if (event.rehearsalPoint)
        return { x: event.rehearsalPoint.x * width, y: event.rehearsalPoint.y * height };
      const box = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - box.left) / box.width) * width,
        y: ((event.clientY - box.top) / box.height) * height,
      };
    },
    onKey(handler) {
      window.addEventListener('keydown', (event) => {
        if (
          event.ctrlKey ||
          event.metaKey ||
          event.altKey ||
          event.target?.closest?.('button, input, textarea, select, [contenteditable=true]')
        )
          return;
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key))
          event.preventDefault();
        handler(event);
      });
    },
  };
}
