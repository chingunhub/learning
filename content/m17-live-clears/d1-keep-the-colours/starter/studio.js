// A read-only test bench. The stage runs your functions at the boundary between
// a change in the game, an event, and a picture. Nothing here grades your code.
import { gameState, update, takeEvents } from './engine/game.js';
import { dropDistance } from './engine/collision.js';
import { handleKey, releaseKey } from './engine/input.js';
import { prepare, positions } from './fixtures.js';
import { paint } from './view.js';
import './studio.css';

export function openStudio(step, parts) {
  const $ = (id) => document.getElementById(id);
  const option = (name) => `<option>${name}</option>`;
  $('root').innerHTML = `
    <div class="toolbar">
      <select id="fixture" aria-label="Rehearsal position">${positions
        .filter((p) => step >= 3 || p !== 'High spawn')
        .map(option)
        .join('')}</select>
      ${step >= 4 ? '<button id="options" aria-expanded="false" aria-label="Rehearsal options">•••</button>' : ''}
      <button id="reset" title="Restore this position">Reset</button><button id="drop">Drop</button>
    </div>
    <div class="stage" tabindex="0" aria-label="Game. Arrow keys to move, X to turn, Space to drop.">
      <canvas width="1072" height="1252"></canvas>
    </div>
    <div class="toolbar" id="controls">
      <button data-key="ArrowLeft" aria-label="Move left">←</button>
      <button data-key="ArrowRight" aria-label="Move right">→</button>
      <button data-key="ArrowDown" aria-label="Soft drop">↓</button>
      <button data-key="z" aria-label="Turn left">↶</button>
      <button data-key="x" aria-label="Turn right">↷</button>
      <button data-key="c">Hold</button>
    </div>
    ${
      step >= 4
        ? `
      <div class="toolbar timeline">
        <button id="pause">Pause</button>
        <input id="scrub" aria-label="Inspect last landing" type="range" min="0" max="1600" value="0" step="5">
        <output id="age">0 ms</output>
      </div>`
        : ''
    }
    ${
      step >= 5
        ? `<div class="toolbar option">
      <label for="power">Start B2B</label><input id="power" type="range" min="0" max="40" value="7" />
      <output id="value">7</output>
      ${step >= 13 ? '<select id="face" aria-label="Mascot"><option>Master</option><option>Perfect</option><option>Speed</option><option>Wide</option><option>Stacker</option><option>Adaptive</option><option>Counter</option></select>' : ''}
    </div>`
        : ''
    }
    <div class="toolbar option">
      ${step === 2 ? '<label><input id="old" type="checkbox"> Old timing</label>' : ''}
      ${step >= 4 ? '<label><input id="still" type="checkbox"> Still</label>' : ''}
      ${step >= 8 ? '<label><input id="skin" type="checkbox" checked> Bubbles</label>' : ''}
      ${step >= 11 ? '<label><input id="sound" type="checkbox"> Sound</label>' : ''}
      ${step >= 11 ? '<button id="listen">Hear last</button>' : ''}
    </div>
    ${
      parts.ocean
        ? `
    <div class="toolbar option water">
      <select id="scene" aria-label="Environment">
        <option value="auto">Deep water</option>
        <option value="canvas">Canvas 2D</option>
        <option value="sky">Sky</option>
      </select>
      <button id="testContext" hidden>Test loss</button>
      <output id="device"></output>
    </div>`
        : ''
    }
    <output id="readout"></output>
    <details><summary>Keys &amp; rehearsal</summary>
      <p>Focus the well. Arrows move, X and Z turn, A turns twice, C holds, Space drops. R resets. The first action starts the clock.</p>
      <p>Pick a position to replay the same moment. Free play starts with an empty board.
        ${step >= 4 ? 'Scrubbing pauses play and replays the latest picture in isolation. Resume returns to the live game. Still reduces motion.' : ''}
      </p>
    </details>
  `;
  const canvas = document.querySelector('canvas');
  const ctx = canvas.getContext('2d', { alpha: !!parts.ocean });
  const stage = canvas.parentElement;
  $('fixture').value =
    step === 6 ? 'Spin' : step === 13 ? 'Perfect' : step === 3 ? 'High spawn' : 'Four';
  if ($('still')) $('still').checked = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const checked = (name) => !!$(name)?.checked;
  const fixture = () => $('fixture').value;
  const face = () => $('face')?.value.toLowerCase() || 'master';
  let game, freeze, idle, inspect, clock, heat, show, saved, status, sound;
  let audio = null;
  let message = '';

  let ocean = null;
  function chooseWater() {
    ocean?.dispose();
    ocean = null;
    const scene = $('scene').value;
    $('testContext').hidden = true;
    $('device').textContent = '';
    if (scene === 'sky') return;
    ocean = parts.ocean(stage, {
      useCanvas: scene === 'canvas',
      report(label, testable, lost) {
        $('device').textContent = label;
        $('testContext').hidden = !testable;
        $('testContext').textContent = lost ? 'Restore' : 'Test loss';
        $('testContext').disabled = false;
      },
    });
  }
  if (parts.ocean) {
    chooseWater();
    $('scene').onchange = () => {
      chooseWater();
      draw();
    };
    $('testContext').onclick = () => {
      $('testContext').disabled = true;
      ocean?.test();
      stage.focus({ preventScroll: true });
    };
    window.addEventListener('pagehide', (e) => {
      if (!e.persisted) ocean?.dispose();
    });
  }

  function rescue() {
    if (game.over && parts.headroom?.rescue(game)) {
      status = 'Rescued · move left twice';
      return true;
    }
    return false;
  }

  function reset() {
    game = prepare(fixture(), checked('old'), Number($('power')?.value || 0));
    inspect = null;
    status = '';
    saved = [];
    recent = null;
    show = { marks: [], title: '' };
    sound = [];
    heat = clock = 0;
    if (parts.sky && checked('still')) heat = parts.sky.target(game.combo, game.backToBack);
    idle = true;
    freeze = false;
    if ($('pause')) $('pause').textContent = 'Pause';
    if ($('power')) $('value').value = $('power').value;
    if ($('scrub')) $('scrub').value = 0;
    rescue();
    draw();
  }

  // The browser requires a gesture. No audio context is created by opening a drill.
  function enableSound() {
    if (!checked('sound')) return;
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  }

  function listen() {
    if (!audio || !checked('sound')) return;
    if (parts.synth) parts.synth.play(audio, sound, false);
    else if (parts.motif) {
      // A plain audition tone for drill 11. You give it an envelope next.
      for (const note of sound.slice(0, 10)) {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        const start = audio.currentTime + Math.max(0, Math.min(1500, note.at)) / 1000;
        osc.frequency.value = Math.min(2000, Math.max(40, note.hz));
        gain.gain.setValueAtTime(0.04, start);
        gain.gain.linearRampToValueAtTime(0, start + 0.1);
        osc.connect(gain).connect(audio.destination);
        osc.start(start);
        osc.stop(start + 0.11);
      }
    }
  }

  function advance(dt, note = null) {
    // Through drill 13 we can only show the latest note. Drill 14 composes the overlapping ones.
    if (parts.director) show = parts.director.advance(show, dt, note);
    else if (note) show = { marks: [{ note, age: 0 }], title: '' };
    else if (show.marks.length) show.marks[0].age += dt;
    if (note) recent = { note, age: 0 };
    else if (recent) recent.age += dt;
    if (note) {
      saved = note.cells;
      sound = parts.motif?.score(note) ?? [];
      listen();
    }
  }

  function act(input, dt = 0) {
    if (freeze || game.over) return;
    if (input) idle = false;
    const danger = parts.headroom?.inDanger(game.grid);
    const combo = game.combo;
    const distance = input === ' ' ? dropDistance(game.grid, game.piece) : 0;
    const state = gameState(game);
    if (input) handleKey(game, input);
    else update(game, dt);

    if (step === 1) {
      if (game.clearing || game.entryTimer !== null) {
        saved = parts.capture.takeCells(game);
        freeze = true;
      }
      return;
    }
    // A no-clear can already have tried and failed to spawn. Let a rescued
    // entry reach the same path as any other entry, draining its note once.
    const caught = rescue();
    const note = checked('old') || game.over ? takeEvents(game)[0] : parts.resolve.release(game);
    if (note) {
      const detail = {
        ...note,
        cells: note.cells ?? [],
        distance,
        clutch: !!danger && note.rows > 0,
        lost: note.combo ? 0 : combo,
      };
      advance(0, detail);
      if (!caught) status = detail.clutch ? 'Clutch clear' : '';
    }
    if (
      state !== 'over' &&
      !caught &&
      rescue() &&
      gameState(game) === 'entering' &&
      !checked('old')
    )
      update(game, 0);
  }

  function press(key, tap = false) {
    enableSound();
    stage.focus({ preventScroll: true });
    if (key === 'r') return reset();
    if (key === 'p') return $('pause')?.click();
    act(key);
    if (tap) releaseKey(game, key);
    draw();
  }

  if ($('options'))
    $('options').onclick = () => {
      const open = $('root').classList.toggle('expanded');
      $('options').setAttribute('aria-expanded', String(open));
    };
  $('fixture').onchange = reset;
  $('reset').onclick = () => {
    reset();
    stage.focus({ preventScroll: true });
  };
  $('drop').onclick = () => press(' ', true);
  for (const button of document.querySelectorAll('[data-key]')) {
    button.onclick = () => press(button.dataset.key, true);
  }
  const keys = [
    'ArrowLeft',
    'ArrowRight',
    'ArrowUp',
    'ArrowDown',
    ' ',
    'c',
    'z',
    'x',
    'a',
    'r',
    'p',
  ];
  const mapped = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
  stage.onkeydown = (e) => {
    if (!keys.includes(mapped(e)) || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    if (!e.repeat) press(mapped(e));
  };
  window.addEventListener('keyup', (e) => releaseKey(game, mapped(e)));
  window.addEventListener('blur', () => {
    game.moveDir = 0;
    game.softDrop = false;
  });
  if ($('old')) $('old').onchange = reset;
  if ($('power')) $('power').oninput = reset;
  if ($('sound'))
    $('sound').onchange = () => {
      if (checked('sound')) enableSound();
      else if (audio) {
        audio.close().catch(() => {});
        audio = null;
      }
    };
  if ($('listen'))
    $('listen').onclick = () => {
      if (!checked('sound')) $('sound').checked = true;
      enableSound();
      listen();
    };
  window.addEventListener('pagehide', () => {
    audio?.close().catch(() => {});
  });
  if ($('pause')) {
    $('pause').onclick = () => {
      freeze = !freeze;
      if (!freeze) inspect = null;
      $('pause').textContent = freeze ? 'Resume' : 'Pause';
      draw();
      stage.focus({ preventScroll: true });
    };
    $('scrub').oninput = () => {
      freeze = true;
      inspect = Number($('scrub').value);
      $('pause').textContent = 'Resume';
      draw();
    };
  }

  function draw() {
    const still = checked('still');
    if (still && parts.sky) heat = parts.sky.target(game.combo, game.backToBack);
    const current = show.marks.at(-1) || recent;
    const age = Math.round(inspect ?? current?.age ?? 0);
    const note = current?.note;
    if ($('scrub')) {
      const position = Math.min(1600, age);
      if (inspect === null && +$('scrub').value !== position) $('scrub').value = position;
      const stamp = position + ' ms';
      if ($('age').value !== stamp) $('age').value = stamp;
    }
    const marks = inspect === null ? show.marks : note ? [{ note, age }] : [];
    const visible =
      parts.director && inspect !== null
        ? parts.director.advance({ marks, title: '' }, 0, null)
        : show;
    ocean?.draw(clock, heat, still);
    const offsets = paint(ctx, game, parts, {
      ocean: !!ocean,
      step,
      still,
      saved,
      marks,
      age,
      note,
      heat,
      title: visible.title,
      clock,
      frozen: freeze,
      bubbles: checked('skin'),
      face: face(),
      sound,
    });
    const state = gameState(game);
    let text = status;
    if (step === 1)
      text = freeze
        ? `${saved.length} cells saved · Reset to repeat`
        : 'Drop to capture the full rows';
    else if (game.over) text = 'Blocked spawn · Reset to play again';
    else if (state !== 'playing')
      text = `${state} · ${checked('old') ? 'old timing' : 'waiting for release()'}`;
    else if (!text && !note) text = 'Ready · Drop or focus the well';
    else if (step === 4)
      text = `${note?.distance ?? 0} rows · ${offsets.toFixed(2)} px displacement`;
    else if (step === 11 || step === 12)
      text = sound.length
        ? sound.map((n) => Math.round(n.hz) + ' Hz').join(' · ')
        : 'Drop to compose a sound';
    else if (!text && note)
      text = `${note.perfect ? 'Perfect' : note.spin !== 'none' ? note.type + ' spin' : note.rows + ' lines'} · +${note.points} pts · ${saved.length} cells`;
    if (message !== text) {
      $('readout').textContent = text;
      message = text;
    }
    schedule();
  }

  let recent = null;
  let previous = 0;
  let raf = 0;
  let visible = true;
  function schedule() {
    if (
      !raf &&
      visible &&
      !document.hidden &&
      !freeze &&
      !game.over &&
      (!checked('still') || !idle)
    )
      raf = requestAnimationFrame(frame);
  }
  function frame(ms) {
    raf = 0;
    const dt = previous ? Math.max(0, Math.min(ms - previous, 80)) : 0;
    previous = ms;
    if (freeze || !visible || document.hidden) return;
    clock += dt;
    advance(dt);
    if (!idle) act(null, dt);
    if (parts.sky) heat = parts.sky.follow(heat, parts.sky.target(game.combo, game.backToBack), dt);
    draw();
  }
  // Keep graphics sharp without paying for a 2x surface in a narrow pane.
  function resize() {
    const width = Math.min(canvas.clientWidth, (canvas.clientHeight * 536) / 626);
    const scale = width * devicePixelRatio > 565 ? 2 : 1;
    if (canvas.width !== 536 * scale) {
      canvas.width = 536 * scale;
      canvas.height = 626 * scale;
    }
    draw();
  }
  document.addEventListener('visibilitychange', () => {
    previous = 0;
    schedule();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    previous = 0;
    schedule();
  }).observe(stage);
  new ResizeObserver(resize).observe(stage);
  for (const field of ['face', 'still', 'skin']) {
    $(field)?.addEventListener('change', draw);
  }
  reset();
  resize();
}
