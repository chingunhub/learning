// The stage calls draw(ms, heat, still). Nothing in here knows how a piece moves.
import { buildProgram } from './compile.js';
import { makeFrame } from './uniforms.js';
import { createStrip } from './strip.js';
import { pack } from './current.js';
import { vertex, fragment } from './water.js';
import { tide } from './tide.js';
import { shoal } from './shoal.js';

const samples = 256;

function scene(gl, bytes) {
  const program = buildProgram(gl, vertex, fragment(true, false));
  let strip;
  try {
    const frame = makeFrame(gl, program);
    strip = createStrip(gl, samples);
    return {
      draw(ms, heat, still) {
        strip.update(bytes);
        frame(ms, heat, still);
      },
      dispose() {
        strip.dispose();
        gl.deleteProgram(program);
      },
    };
  } catch (error) {
    strip?.dispose();
    gl.deleteProgram(program);
    throw error;
  }
}

export function ocean(container, { useCanvas = false, report = () => {} } = {}) {
  const layers = document.createElement('div');
  layers.className = 'ocean';
  layers.setAttribute('aria-hidden', 'true');
  const surface = () => {
    const canvas = document.createElement('canvas');
    layers.append(canvas);
    return canvas;
  };
  const gpu = surface(),
    backup = surface();
  container.prepend(layers);
  const bytes = new Uint8Array(samples * 4);
  let device,
    alternative,
    lost = false,
    error = '',
    working = false,
    generation = 0;
  const controller = useCanvas
    ? null
    : tide(gpu, (gl) => {
        device = gl;
        try {
          const result = scene(gl, bytes);
          generation++;
          error = '';
          return result;
        } catch (problem) {
          error = problem.message;
          throw problem;
        }
      });
  let extension = device?.getExtension('WEBGL_lose_context');
  let frame = [0, 0, true],
    previous = null,
    closed = false;

  function describe() {
    let message = 'Canvas 2D';
    if (lost) message += ' · context lost';
    else if (working) message = 'WebGL 2 · build ' + generation;
    else if (error) message += ' · ' + error;
    report(message, !!extension && (working || lost), lost);
  }

  // Don't draw a second animated scene at the full game refresh rate.
  function draw(ms, heat, still, force = false) {
    if (closed) return;
    frame = [ms, heat, still];
    if (!force && previous && previous[2] === still) {
      if (still && heat === previous[1]) return;
      if (
        !still &&
        ms >= previous[0] &&
        ms - previous[0] < 32 &&
        Math.abs(heat - previous[1]) < 0.1
      )
        return;
    }
    previous = frame;
    const seconds = still ? 0 : ms / 1000;
    pack(bytes, seconds, heat);
    const drawn = !!controller?.draw(ms, heat, still) && !lost;
    if (!drawn) {
      alternative ??= shoal(backup);
      alternative(bytes, seconds, heat);
    }
    if (force || working !== drawn) {
      working = drawn;
      gpu.hidden = !drawn;
      backup.hidden = drawn;
      describe();
    }
  }

  function resize() {
    const w = layers.clientWidth,
      h = layers.clientHeight;
    if (closed || !w || !h) return;
    const ratio = Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(510000 / (w * h)));
    for (const canvas of [gpu, backup]) {
      const width = Math.max(1, Math.round(w * ratio));
      const height = Math.max(1, Math.round(h * ratio));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
    }
    draw(...frame, true);
  }
  function onLoss() {
    lost = true;
    draw(...frame, true);
  }
  function onRestore() {
    lost = false;
    extension = device?.getExtension('WEBGL_lose_context');
    draw(...frame, true);
  }
  gpu.addEventListener('webglcontextlost', onLoss);
  gpu.addEventListener('webglcontextrestored', onRestore);
  const observer = new ResizeObserver(resize);
  observer.observe(layers);
  resize();

  return {
    draw,
    // Use only in the single-player rehearsal, never in a real match.
    test() {
      if (closed || !extension) return;
      if (lost) extension.restoreContext();
      else extension.loseContext();
    },
    dispose() {
      if (closed) return;
      closed = true;
      observer.disconnect();
      gpu.removeEventListener('webglcontextlost', onLoss);
      gpu.removeEventListener('webglcontextrestored', onRestore);
      controller?.dispose();
      layers.remove();
    },
  };
}
