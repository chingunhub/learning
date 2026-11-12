// The page a drill's live preview runs in. A task's preview.js imports it as '@blockfall/stage'.
// It makes the canvas, keeps it sharp on high-density screens, scales it to fit the pane, and
// gives the preview a few small helpers. Learner code only ever sees `ctx`.

const style = document.createElement('style');
style.textContent = `
  html, body { height: 100%; }
  body { margin: 0; background: #0e1320; color: #c9d1e3; font: 13px/1.45 system-ui, 'Segoe UI', sans-serif; }
  #root { height: 100%; display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 10px; box-sizing: border-box; }
  .stage-canvas { flex: 0 1 auto; min-height: 0; max-width: 100%; border-radius: 6px; outline: 1px dashed #2b3550; outline-offset: 2px;
    background: repeating-conic-gradient(#131a2a 0% 25%, #101625 0% 50%) 0 0 / 20px 20px; }
  .stage-bar { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; }
  .stage-bar:empty, .stage-status:empty, .stage-say:empty { display: none; }
  .stage-bar button { font: inherit; color: #dfe6f5; background: #1b2438; border: 1px solid #2f3b58; border-radius: 6px; padding: 3px 9px; cursor: pointer; }
  .stage-bar button:hover { background: #243050; }
  .stage-bar button.on { border-color: #7c5cff; background: #2a2552; }
  .stage-status { font: 12px/1.5 'Cascadia Code', Consolas, ui-monospace, monospace; color: #9fb0d0; text-align: center; white-space: pre-wrap; }
  .stage-say { max-width: 320px; padding: 8px 10px; border: 1px solid #4a3f1d; background: #2a2412; color: #f3dfa0; border-radius: 8px; white-space: pre-wrap; }
  .preview-error { margin: 0; max-width: 100%; box-sizing: border-box; white-space: pre-wrap; color: #ffb4a8; background: #2c1614; border: 1px solid #5a2a25;
    border-radius: 8px; padding: 8px 10px; font: 12px/1.45 'Cascadia Code', Consolas, ui-monospace, monospace; }
`;
document.head.append(style);

/**
 * createStage({ width, height }) → { canvas, ctx, say, status, button, point, onKey }
 *
 *   say(text)            a notice under the canvas ('' clears it): used when learner code isn't ready
 *   status(text)         one line of monospace read-out under the canvas
 *   button(label, fn)    adds a button above the canvas; returns it
 *   point(event)         a mouse event's position in canvas coordinates
 *   onKey(fn)            key presses, with the page's own scrolling switched off for game keys
 */
export function createStage({ width, height }) {
  const root = document.getElementById('root');
  root.replaceChildren();
  const bar = document.createElement('div');
  bar.className = 'stage-bar';
  const canvas = document.createElement('canvas');
  canvas.className = 'stage-canvas';
  const statusEl = document.createElement('div');
  statusEl.className = 'stage-status';
  const sayEl = document.createElement('div');
  sayEl.className = 'stage-say';
  root.append(bar, canvas, statusEl, sayEl);

  // More real pixels than CSS pixels on sharp screens; the scale keeps drawing code in plain units.
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  canvas.style.aspectRatio = `${width} / ${height}`;
  canvas.style.height = `${height}px`;
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);

  return {
    canvas,
    ctx,
    say(text) {
      sayEl.textContent = text ?? '';
    },
    status(text) {
      statusEl.textContent = text ?? '';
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
      const box = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - box.left) / box.width) * width,
        y: ((event.clientY - box.top) / box.height) * height,
      };
    },
    onKey(handler) {
      window.addEventListener('keydown', (event) => {
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault();
        handler(event);
      });
    },
  };
}
