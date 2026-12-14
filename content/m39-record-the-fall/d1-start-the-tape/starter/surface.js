import { commands, examples } from './fixtures.js';

export const el = (id) => document.getElementById(id);
export const on = (id, fn) => el(id).addEventListener('click', fn);
export const visible = (id, yes) => {
  el(id).hidden = !yes;
};
export const pressed = (id, yes) => el(id).setAttribute('aria-pressed', yes ? 'true' : 'false');
export const say = (id, text) => {
  if (el(id).textContent !== String(text)) el(id).textContent = text;
};
export const time = (n) => ((n || 0) / 50).toFixed(2) + ' s';
export const clamp = (n, low, high) => Math.max(low, Math.min(n, high));

function well(id, name) {
  return `<section class="well" id="${id}">
    <div class="well-tag"><i></i><b id="${id}-tag">${name}</b><span id="${id}-score"></span></div>
    <canvas id="${id}-field" aria-label="${name} board" width="440" height="880"></canvas>
    <div class="well-result" id="${id}-result"></div>
  </section>`;
}

// Only fixed labels and the supplied command list are used to construct the template.
// Imported tapes and boards go through textContent or form values.
export function surface(level) {
  const keys = Object.entries(commands)
    .map(
      ([key, label]) =>
        `<button data-key="${key}" aria-label="${label}" title="${label} (${key})">${label}<kbd>${key}</kbd></button>`,
    )
    .join('');
  el('root').innerHTML = `<main id="desk">
  <header>
    <div class="brand"><svg viewBox="0 0 34 34" width="32" height="32" aria-hidden="true">
      <path fill="none" d="M9 6a14 14 0 1 1-5 13M3 4v8h8" stroke="currentColor" stroke-width="3.3" stroke-linejoin="round"/>
      <path fill="currentColor" d="M14 10.5v13l11-6.5z"/>
    </svg><span>Replay lab</span></div>
    <nav aria-label="Station" id="stations" data-level="7">
      <button id="replay">Replay</button><button id="workshop">Workshop</button>
      <button id="race" data-level="12">Race</button>
    </nav>
    <button id="audio" title="Toggle feedback sounds" aria-pressed="false" aria-label="Sound">
      <svg viewBox="0 0 24 24" height="17" width="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-5v16l-5-5H3z"/><path class="loud" d="M16 8q4 4 0 8M19 5q7 7 0 14"/><path class="quiet" d="m16 10 5 5m-5 0 5-5"/></svg>
    </button>
  </header>
  <div class="stage">
    <section id="frame-log" hidden aria-label="Recording details">
      <div class="head"><b id="clock-title">Frames 1–12</b><small>20 ms each</small></div>
      <div id="steps" role="list" aria-label="Recent frames"></div>
      <div class="clock-counts">
        <span>Frames <b id="frame-count">0</b></span>
        <span>Quiet <b id="quiet-count">0</b></span>
        <span>Events <b id="input-count">0</b></span>
      </div>
      <div class="latest"><small>tape.events.at(-1)</small><code id="last-mark">undefined</code></div>
    </section>
    <div id="screen" class="screen">
      ${well('primary', 'You')}${well('rival', 'Original')}
      <aside id="data">
        <small>Next</small><canvas id="next" width="252" height="44"></canvas>
        <div id="held"><small>Hold</small><canvas id="pocket" width="84" height="44"></canvas><span id="empty">—</span></div>
        <dl><dt>Lines</dt><dd id="lines">0</dd><dt>Locks</dt><dd id="locks">0</dd>
          <dt>Row · Col</dt><dd id="pose"></dd><dt>Gravity</dt><dd id="gravity"></dd></dl>
      </aside>
    </div>
    <section id="drawing" hidden>
      <div class="head"><b id="board-title"></b><small>10 × 8</small></div>
      <div id="cells" aria-label="Puzzle editor" role="group"></div>
      <div class="row tools">
        <div class="seg"><button id="paint">Paint</button><button id="erase">Erase</button></div>
        <button id="undo">Undo</button><button id="blank">Blank</button>
      </div>
      <div class="row">
        <label>Gap <select id="gap"></select></label><button id="lift">Add row</button>
        <span id="filled"></span>
      </div>
    </section>
    <section class="console">
      <div id="scenario" hidden>
        <div class="row pick">
          <select aria-label="Challenge" id="preset"></select>
          <span id="goal-tag"></span>
        </div>
      </div>
      <div id="builder" hidden>
        <div class="row spec">
          <label>Finish<select id="goal"><option value="spin">Full T-spin</option><option value="perfect">Perfect clear</option></select></label>
          <label>Queue<input id="pieces" type="text" maxlength="4" spellcheck="false" autocapitalize="characters" autocomplete="off" /></label>
        </div>
        <p id="validation"></p>
        <div data-level="8" class="panel">
          <label for="code">Board code</label>
          <div class="row code-row"><input type="text" id="code" autocomplete="off" maxlength="96" spellcheck="false"/><button id="copy-code">Copy</button></div>
          <div class="row"><button id="read">Load board</button><button class="flat" id="restore">Current code</button></div>
        </div>
        <div data-level="10" class="row search">
          <button id="land">Find landings</button>
          <label data-level="11">Budget <input id="budget" type="number" min="0" max="100" step="1" value="24"/></label>
          <button data-level="11" id="solve">Solve</button>
        </div>
        <div id="paths" hidden>
          <div class="row">
            <button id="prev-route" aria-label="Previous landing">‹</button>
            <select id="route" aria-label="Landing"></select>
            <button id="next-route" aria-label="Next landing">›</button>
            <button id="prove">Play proof</button>
          </div>
          <div id="path-keys"></div><div id="placement" aria-live="polite"></div>
        </div>
        <div class="row"><button class="primary grow" id="try">Play puzzle</button><button data-level="12" id="duel">Race puzzle</button></div>
      </div>
      <div id="timeline">
        <div class="head">
          <div class="name"><b id="run"></b><span id="state"></span></div>
          <output id="time"></output>
        </div>
        <div class="row metrics"><span id="position"></span><span id="pressed"></span></div>
        <div class="strip" id="strip">
          <canvas id="marks" width="960" height="100" aria-label="Input timeline"></canvas>
          <input data-level="3" type="range" min="0" value="0" step="1" id="frame" aria-label="Frame"/>
        </div>
        <div class="keylist" id="events" aria-label="Input marks"></div>
        <div id="transport">
          <div class="row controls">
            <button aria-label="Previous frame" title="Previous frame (←)" id="prev">
              <svg viewBox="0 0 20 20"><path d="M5 3h2v14H5zm3 7 8-6v12z"/></svg>
            </button>
            <button id="play" class="primary grow">Play</button>
            <button aria-label="Next frame" title="Next frame (→)" id="next-frame">
              <svg viewBox="0 0 20 20"><path d="M13 3h2v14h-2zm-1 7L4 4v12z"/></svg>
            </button>
            <select id="rate" aria-label="Playback speed">
              <option value="0.25">¼×</option><option value="0.5">½×</option><option value="1" selected>1×</option><option value="2">2×</option>
            </select>
          </div>
          <div class="row sources">
            <button id="study">Stack study</button><button id="record">Record</button>
            <button data-level="4" id="take">Take over</button>
            <button data-level="6" id="file">Tape file</button>
          </div>
          <div class="row transfers" data-level="6">
            <button id="match">CPU duel</button><button id="swap" hidden>Swap seats</button>
            <button id="snapshot" data-level="7">Train here</button>
          </div>
          <div id="editing" data-level="4" class="panel">
            <div class="row">
              <div class="seg"><button id="current">My take</button><button id="original">Original</button></div>
              <button data-level="5" id="compare">Compare</button>
            </div>
            <div id="edit-row" class="row">
              <select id="command" aria-label="Replacement key"></select>
              <button id="replace">Set key</button><button id="delete">Erase key</button>
            </div>
            <div id="diff" class="row" hidden><button id="jump">First change</button><span id="delta"></span></div>
          </div>
          <section hidden id="archive" class="panel">
            <div class="row"><label for="file-text">Recording · JSON</label>
              <select id="lanes" aria-label="Include in recording" hidden>
                <option value="one">Active lane</option><option value="both">Both seats</option>
              </select>
              <button id="close-file" class="flat">Close</button>
            </div>
            <textarea id="file-text" rows="3" maxlength="100001" spellcheck="false"></textarea>
            <input id="pick-file" type="file" accept=".json,application/json" hidden>
            <div class="row"><button id="open-file">Open JSON</button><button id="save-file">Save JSON</button><button id="copy-file">Copy tape</button></div>
            <div class="row"><button id="load-file" class="primary">Load tape</button>
              <button data-level="12" id="use-ghost">Race tape</button>
            </div>
          </section>
        </div>
      </div>
      <div id="practice" hidden>
        <div id="opponent">
          <div class="scoreline"><span id="race-vs"></span><span id="target"></span></div>
          <div class="racebar"><i id="race-fill"></i></div>
          <div class="row"><span id="pb"></span><button id="best">Race best</button><button id="demo">Race demo</button></div>
        </div>
        <div class="row"><button id="again" class="primary grow">Restart</button><button id="review">Replay attempt</button></div>
      </div>
      <div id="entry">
        <div class="row" id="manual">
          <button id="reset">Reset</button><button id="wait10">Wait 10</button>
          <button id="wait25" data-level="2">Wait 25</button><button id="switch" data-level="2">Puzzle</button>
        </div>
        <div class="row" id="stopping"><button id="stop" class="grow">Stop</button></div>
        <div class="keypad" id="keypad">${keys}</div>
        <p class="mapping">Arrows move or turn. Space drops. S slides without locking.</p>
      </div>
      <p id="message" role="status"></p>
    </section>
  </div>
  </main>`;
  for (const node of document.querySelectorAll('[data-level]')) {
    if (Number(node.dataset.level) > level) node.hidden = true;
  }
  for (const [k, label] of Object.entries(commands)) el('command').add(new Option(k + ' · ' + label, k));
  for (const [i, sample] of examples.entries()) el('preset').add(new Option(sample.name, i));
  el('preset').add(new Option('Custom', -1));
  for (let i = 0; i < 10; i++) el('gap').add(new Option(String(i), i));
  el('gap').value = 4;
}

// Drill one exposes the recording itself, before a game driver exists.
export function displayTape(tape) {
  const from = Math.max(1, tape.frames - 11);
  const previous = Number(el('frame-count').textContent);
  say('clock-title', 'Frames ' + from + '–' + (from + 11));
  say('frame-count', tape.frames);
  say('quiet-count', tape.frames - tape.events.length);
  say('input-count', tape.events.length);
  const mark = tape.events.at(-1);
  say('last-mark', mark ? JSON.stringify(mark) : 'undefined');
  const steps = el('steps');
  const recent = new Map(tape.events.slice(-12).map((e) => [e.frame, e.key]));
  for (let i = 0; i < 12; i++) {
    const n = from + i;
    const cell = steps.children[i] ?? document.createElement('span');
    const key = recent.get(n);
    const kind = n > tape.frames ? 'future' : key ? 'input' : 'quiet';
    cell.setAttribute('role', 'listitem');
    cell.setAttribute('aria-label', 'Frame ' + n + ' · ' + (commands[key] ?? kind));
    cell.dataset.kind = kind;
    cell.dataset.key = key ?? '';
    const number = document.createElement('small');
    number.textContent = n;
    const value = document.createElement('b');
    value.textContent = key ?? (kind === 'quiet' ? '·' : '');
    cell.replaceChildren(number, value);
    if (!cell.parentElement) steps.append(cell);
    if (n > previous && n <= tape.frames && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      cell.animate(
        [
          { transform: 'translateY(3px)', opacity: 0.45 },
          { transform: 'translateY(0)', opacity: 1 },
        ],
        { duration: 170, delay: Math.max(0, n - previous - 1) * 20 },
      );
    }
  }
}

export function feedback() {
  let ctx;
  let enabled = false;
  function tick(kind) {
    if (!enabled || !ctx) return;
    const notes = { key: [440], drop: [174, 261], win: [392, 587, 784, 988] }[kind];
    notes.forEach((hz, i) => {
      const source = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + i * (kind === 'win' ? 0.065 : 0.018);
      const end = start + (kind === 'key' ? 0.06 : 0.25);
      source.type = kind === 'drop' ? 'triangle' : 'sine';
      source.frequency.setValueAtTime(hz, start);
      source.frequency.exponentialRampToValueAtTime(kind === 'drop' ? hz / 2 : hz * 1.03, end);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.052, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      source.connect(gain).connect(ctx.destination);
      source.start(start);
      source.stop(end);
    });
  }
  on('audio', () => {
    if (!window.AudioContext) return say('message', 'Sound is unavailable in this browser.');
    ctx ??= new AudioContext();
    ctx.resume();
    enabled = !enabled;
    pressed('audio', enabled);
    tick('key');
  });
  return tick;
}

export async function copy(id) {
  const field = el(id);
  if (!field.value) return;
  field.select();
  try {
    await navigator.clipboard.writeText(field.value);
    say('message', 'Copied. Paste it into the same field on another device.');
  } catch {
    say('message', 'Text selected. Press Ctrl+C or ⌘C to copy.');
  }
}
