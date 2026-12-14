// Inspector for the light exercises. No code here grades an answer.
import './tank.css';
export const $ = (id) => document.getElementById(id);
const clamp = (v, max) => Math.min(max, Math.max(0, v));
export function panel(name, controls) {
  $('root').innerHTML = `<div class="head"><b>${name}</b><span id="device"></span></div>
    <div class="screen" id="tank"><canvas id="image"></canvas></div>
    ${controls}<output id="readout"></output>`;
}
export function slider(id, label, min, max, step, value) {
  return `<label class="row"><span>${label}</span>
    <input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}" aria-label="${label}">
    <output class="value" id="${id}Value">${value}</output></label>`;
}
export function write(message, error = false) {
  $('readout').textContent = message;
  $('readout').dataset.kind = error ? 'error' : '';
}
function pixels(module) {
  panel(
    'Light at one point',
    `<div class="controls">
    <button id="coarse" aria-pressed="true">Pixels</button><button id="smooth" aria-pressed="false">Smooth</button>
    <button id="mask" aria-pressed="false">Ink only</button></div>
    ${slider('radius', 'Radius', 0.06, 0.44, 0.01, 0.3)}
    ${slider('edge', 'Feather', 0.005, 0.16, 0.005, 0.055)}`,
  );
  const canvas = $('image'),
    ctx = canvas.getContext('2d', { alpha: false });
  canvas.className = 'fine';
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Select a pixel with the arrow keys');
  const chip = document.createElement('canvas'),
    c = chip.getContext('2d');
  let smooth = false,
    plain = false,
    u = 0.55,
    v = 0.26,
    width = 0,
    height = 0;
  function draw() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    canvas.width = Math.round(w * 1.6);
    canvas.height = Math.round(h * 1.6);
    const scale = canvas.height / h;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const density = Math.min(smooth ? 200 : 21, Math.min(w, h) / (smooth ? 1.3 : 13));
    height = Math.max(7, Math.round(density));
    width = Math.max(5, Math.round((w / h) * height));
    chip.width = width;
    chip.height = height;
    const radius = +$('radius').value,
      edge = +$('edge').value;
    $('radiusValue').value = radius.toFixed(2);
    $('edgeValue').value = edge.toFixed(3);
    const img = c.createImageData(width, height);
    const col = Math.floor(clamp(u * width, width - 1)),
      row = Math.floor(clamp(v * height, height - 1));
    let report;
    let p = 0;
    for (let r = 0; r < height; r++)
      for (let j = 0; j < width; j++) {
        const [x, y] = module.point(j, r, width, height);
        const d = Math.hypot(x, y) - radius;
        const light = module.ink(d, edge);
        if (r === row && j === col) report = { x, y, d, light };
        if (plain) {
          img.data[p++] = img.data[p++] = img.data[p++] = 255 * light;
        } else {
          const glow = light * (1 - light) * 3;
          const mist = Math.exp(-11 * Math.abs(d));
          img.data[p++] = 7 + light * 25 + glow * 128 + mist * 30;
          img.data[p++] = 17 + light * 122 + glow * 146 + mist * 73;
          img.data[p++] = 39 + light * 159 + glow * 80 + mist * 63;
        }
        img.data[p++] = 255;
      }
    c.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = smooth;
    ctx.drawImage(chip, 0, 0, w, h);
    const dx = w / width,
      dy = h / height;
    if (!smooth) {
      ctx.strokeStyle = '#09132b92';
      ctx.lineWidth = 0.9;
      for (let r = 0; r < height; r++)
        for (let j = 0; j < width; j++) ctx.strokeRect(j * dx, r * dy, dx, dy);
    }
    const bx = (col + 0.5) * dx,
      by = (row + 0.5) * dy;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#ffdf9c';
    ctx.beginPath();
    ctx.arc(bx, by, Math.max(4, Math.min(dx, dy) * 0.38), 0, 2 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.fillRect(bx - 1, by - 1, 2, 2);
    $('device').textContent = width + ' × ' + height;
    const { x, y, d, light } = report;
    write(
      'Column ' +
        col +
        ' · Row ' +
        row +
        '    (' +
        x.toFixed(3) +
        ', ' +
        y.toFixed(3) +
        ')\nDistance ' +
        d.toFixed(3) +
        '  ·  Ink ' +
        light.toFixed(3),
    );
  }
  const update = (e) => {
    const box = canvas.getBoundingClientRect();
    u = (e.clientX - box.left) / box.width;
    v = (e.clientY - box.top) / box.height;
    draw();
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    update(e);
  };
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) update(e);
  };
  canvas.onkeydown = (e) => {
    const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
      e.key
    ];
    if (!delta) return;
    e.preventDefault();
    u = clamp(u + delta[0] / width, 1 - 0.5 / width);
    v = clamp(v + delta[1] / height, 1 - 0.5 / height);
    draw();
  };
  $('radius').oninput = $('edge').oninput = draw;
  $('mask').onclick = () => {
    plain = !plain;
    $('mask').setAttribute('aria-pressed', plain);
    draw();
  };
  for (const key of ['coarse', 'smooth'])
    $(key).onclick = () => {
      smooth = key === 'smooth';
      $('coarse').setAttribute('aria-pressed', !smooth);
      $('smooth').setAttribute('aria-pressed', smooth);
      draw();
    };
  new ResizeObserver(draw).observe(canvas);
}

// A small practice device for computers that cannot create a WebGL context.
// It recognizes just the two mistakes on this bench.
function practice() {
  return {
    VERTEX_SHADER: 1,
    FRAGMENT_SHADER: 2,
    COMPILE_STATUS: 3,
    LINK_STATUS: 4,
    createShader: (kind) => ({ kind }),
    shaderSource: (s, code) => (s.code = code),
    compileShader: (s) => (s.ok = !s.code.includes('typo')),
    getShaderParameter: (s) => s.ok,
    getShaderInfoLog: () => 'Unknown name “typo”',
    createProgram: () => ({ pair: [] }),
    attachShader: (p, s) => p.pair.push(s),
    linkProgram: (p) => (p.ok = !p.pair.some((s) => s.code.includes('in vec3 tint'))),
    getProgramParameter: (p) => p.ok,
    getProgramInfoLog: () => 'The two tint types disagree',
    deleteProgram() {},
    deleteShader() {},
    detachShader() {},
  };
}

function compiler(module) {
  const vert = `#version 300 es
out vec2 tint;
void main(){
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(p, 0.0, 1.0);
  tint = 0.5 + 0.5*p;
}`;
  const frag = `#version 300 es
precision highp float;
in vec2 tint;
out vec4 colour;
void main(){
  float d = length((tint.xy - 0.5) * vec2(1.6,1.0));
  float rim = exp(-42.0*abs(d-0.29));
  vec3 soft = vec3(0.1,0.3,0.52)*(1.0-smoothstep(0.22,0.3,d));
  colour = vec4(vec3(0.02,0.04,0.12) + soft + vec3(0.45,1.0,0.9)*rim,1.0);
}`;
  panel(
    'Follow a build',
    `<div class="controls"><button id="good">Working</button>
    <button id="broken">Bad shader</button><button id="pair">Bad pair</button></div>
    <div class="flow"><span id="vertex">Vertex</span><span id="fragment">Fragment</span><span id="linker">Link</span></div>`,
  );
  const real = $('image').getContext('webgl2', {
    alpha: false,
    preserveDrawingBuffer: true,
    antialias: false,
  });
  const context = real || practice();
  $('device').textContent = real ? 'WebGL 2' : 'Practice device';
  $('image').width = 640;
  $('image').height = 400;
  $('image').style.objectFit = 'contain';
  const gl = new Proxy(context, {
    get(object, property) {
      const item = object[property];
      if (typeof item !== 'function') return item;
      return (...args) => {
        const result = item.apply(object, args);
        if (property === 'getShaderParameter') {
          const kind = real ? real.getShaderParameter(args[0], real.SHADER_TYPE) : args[0].kind;
          $(kind === context.VERTEX_SHADER ? 'vertex' : 'fragment').dataset.state = result
            ? 'yes'
            : 'no';
        }
        if (property === 'getProgramParameter') $('linker').dataset.state = result ? 'yes' : 'no';
        return result;
      };
    },
  });
  function tryIt(key) {
    for (const id of ['good', 'broken', 'pair']) $(id).setAttribute('aria-pressed', id === key);
    for (const id of ['vertex', 'fragment', 'linker']) $(id).dataset.state = '';
    if (real) real.clear(real.COLOR_BUFFER_BIT);
    const source =
      key === 'broken'
        ? frag.replace('vec3 soft', 'typo soft')
        : key === 'pair'
          ? frag.replace('in vec2 tint', 'in vec3 tint')
          : frag;
    let program;
    try {
      program = module.buildProgram(gl, vert, source);
      if (!program) {
        write('Return the working program from buildProgram to see the result.', true);
        return;
      }
      if (real) {
        real.viewport(0, 0, real.drawingBufferWidth, real.drawingBufferHeight);
        real.useProgram(program);
        real.drawArrays(real.TRIANGLES, 0, 3);
      }
      write(
        real
          ? 'Linked · The program painted the bell.'
          : 'Linked on the practice device. No GPU drawing here.',
      );
    } catch (e) {
      write(e.message, true);
    } finally {
      if (program) gl.deleteProgram(program);
    }
  }
  for (const id of ['good', 'broken', 'pair']) $(id).onclick = () => tryIt(id);
  tryIt('good');
}
export function inspect(step, parts) {
  if (step === 15) pixels(parts.pixels);
  if (step === 16) compiler(parts.compile);
}
