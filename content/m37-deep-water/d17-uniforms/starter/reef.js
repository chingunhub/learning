import { $, panel, slider, write } from './tank.js';

function chart(bytes) {
  const field = $('chart');
  const ctx = field.getContext('2d');
  const count = bytes.length / 4;
  ctx.clearRect(0, 0, field.width, field.height);
  for (let channel = 0; channel < 3; channel++) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = ['#ff8aa3', '#84f4c0', '#84baff'][channel];
    ctx.beginPath();
    for (let i = 0; i < count; i++)
      ctx.lineTo(
        (i * field.width) / (count - 1),
        field.height - (bytes[i * 4 + channel] / 255) * (field.height - 4) - 2,
      );
    ctx.stroke();
  }
}

export function watch(step, { compile, uniforms, current, strip, water }) {
  const width = 256,
    bytes = new Uint8Array(width * 4);
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  panel(
    step === 17 ? 'One draw' : step === 18 ? 'Wave samples' : 'The current',
    `${current ? '<canvas id="chart" width="760" height="108" role="img" aria-label="Three waves"></canvas>' : ''}
    <div class="controls">
      <button class="primary" id="play">Play</button>
      <button id="next">+0.1 s</button>
      <button id="reset">Reset</button>
      <label><input type="checkbox" id="still"> Still</label>
    </div>
    ${slider('time', 'Time', 0, 12000, 10, 0)}
    ${slider('heat', 'Heat', 0, 100, 1, 26)}`,
  );
  const canvas = $('image');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
  $('device').textContent = gl ? 'WebGL 2' : 'No WebGL 2';
  let draw,
    texture,
    program,
    problem = '',
    played = false,
    ms = 0,
    heat = 0.26,
    last = 0,
    raf = 0;
  function build() {
    if (!gl) {
      problem = 'WebGL 2 is off. Use Trace to follow the JavaScript calls.';
      return;
    }
    try {
      program = compile.buildProgram(gl, water.vertex, water.fragment(!!strip, true));
      if (!program) throw Error('Check the program returned by buildProgram().');
      draw = uniforms.makeFrame(gl, program);
      if (strip) texture = strip.createStrip(gl, width);
    } catch (error) {
      problem = error.message;
    }
  }
  $('still').checked = reduced;
  function paint() {
    const still = $('still').checked;
    const t = still ? 0 : ms;
    $('time').value = String(ms);
    $('timeValue').value = (t / 1000).toFixed(2) + ' s';
    $('heatValue').value = heat.toFixed(2);
    $('time').disabled = $('next').disabled = still;
    let message = problem;
    if (current) {
      current.pack(bytes, t / 1000, heat);
      chart(bytes);
    }
    if (gl && !problem) {
      if (typeof draw !== 'function') message = 'Return a function from makeFrame.';
      else if (strip && !texture?.update) message = 'Return a texture controller from createStrip.';
      else {
        try {
          if (texture?.update(bytes) === false)
            throw Error('Upload the wave in update(bytes) to see the current.');
          draw(ms, heat, still);
        } catch (error) {
          message = error.message;
          if (played) pause();
        }
      }
    }
    if (!message) {
      message =
        'Buffer ' +
        canvas.width +
        ' × ' +
        canvas.height +
        ' · ' +
        (still ? 'Still' : t / 1000 + ' s');
      if (current) message += '\nFirst sample · ' + Array.from(bytes.subarray(0, 4)).join('  ');
      if (step === 18) message += ' · Chart only';
    }
    write(message, !!problem);
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio || 1, 1.8, Math.sqrt(580000 / (w * h)));
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    paint();
  }
  function tick(now) {
    if (!played) return;
    if (!last || now - last >= 33) {
      ms = Math.round((ms + (last ? Math.min(100, now - last) : 0)) % 12000);
      last = now;
      paint();
    }
    if (played) raf = requestAnimationFrame(tick);
  }
  function pause() {
    played = false;
    cancelAnimationFrame(raf);
    last = 0;
    $('play').textContent = 'Play';
  }
  $('play').onclick = () => {
    if (played) {
      pause();
      return;
    }
    $('still').checked = false;
    played = true;
    $('play').textContent = 'Pause';
    raf = requestAnimationFrame(tick);
  };
  $('heat').oninput = () => {
    heat = +$('heat').value / 100;
    paint();
  };
  $('time').oninput = () => {
    pause();
    ms = +$('time').value;
    paint();
  };
  $('next').onclick = () => {
    pause();
    ms = (ms + 100) % 12000;
    paint();
  };
  $('still').onchange = () => {
    pause();
    paint();
  };
  $('reset').onclick = () => {
    pause();
    heat = 0.26;
    ms = 0;
    $('heat').value = '26';
    $('still').checked = reduced;
    paint();
  };
  window.addEventListener('pagehide', (e) => {
    pause();
    if (e.persisted) return;
    texture?.dispose?.();
    if (program) gl.deleteProgram(program);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  new ResizeObserver(resize).observe(canvas);
  build();
  resize();
}
