import { drawAvatar } from '@blockfall/art';
import { cable, openPeer, visitor, el, on } from './wire.js';
import './signals.css';

const letters = ['Master', 'Perfect'];
const faces = ['master', 'perfect'];
const demo = [
  ['Join', { kind: 'join', name: '  Lake_7 ', code: 'blue' }],
  ['Ready', { kind: 'ready', value: true }],
  ['Move', { kind: 'input', round: 1, seq: 1, key: 'ArrowLeft' }],
  ['Claim points', { kind: 'input', round: 1, seq: 2, key: ' ', score: 9000, seat: 1 }],
  ['Pause', { kind: 'input', round: 1, seq: 3, key: 'p' }],
  ['Bad JSON', '{"kind":'],
];
const pad = [
  '#f78aa5',
  '#f8a673',
  '#f7d875',
  '#aad387',
  '#74debe',
  '#68ceeb',
  '#749ef0',
  '#9884f8',
  '#be84e2',
  '#e393c5',
];

export function boot(step, p) {
  const lab = step === 4;
  const echo = step === 1;
  const probe = step === 3;
  const side = visitor ? 1 : 0;
  const root = el('root');
  root.classList.add('station');
  root.innerHTML = `
    <header>
      <span id="link" data-state="off">Offline</span>
      <button id="toggle" class="start">Connect</button>
      <button id="peer">Open player 2</button>
    </header>
    <div id="circuit">
      <div class="station-end"><canvas id="me" aria-hidden="true" width="220" height="220"></canvas><b>${letters[side]}</b></div>
      <div id="path">
        <div id="out"><span></span></div>
        <strong>Node</strong>
        <div id="in"><span></span></div>
      </div>
      <div class="station-end"><canvas id="you" aria-hidden="true" width="220" height="220"></canvas><b>${echo || lab ? 'Reply' : letters[1 - side]}</b></div>
    </div>
    <fieldset disabled id="desk">
      <div id="hits" role="group" aria-label="Columns"></div>
      <div id="protocol"><div id="examples"></div>
        <textarea id="raw" maxlength="1024" rows="3" spellcheck="false" aria-label="Raw packet"></textarea>
      </div>
      <div class="station-row">
        <input type="text" id="payload" aria-label="Echo text" value="Hello, well" maxlength="76">
        <button id="go" class="start">${echo ? 'Send' : lab ? 'Inspect' : 'Ping'}</button>
        <button id="train">10 pings</button>
        <label id="delay">
          <span>One way</span><input id="lag" aria-label="One-way delay" type="range" min="0" max="350" step="25" value="50"><b id="ms"></b>
        </label>
      </div>
    </fieldset>
    <div id="timing">
      <canvas id="history" role="img" width="800" height="128" aria-label="Last nine round trips"></canvas>
      <div><small>Last</small><b id="last">–</b></div>
      <div><small>Median</small><b id="median">–</b></div>
      <div><small>Range</small><b id="range">–</b></div>
    </div>
    <div id="advice" role="status"></div>
    <div id="wire-log" aria-label="Messages"></div>`;

  let wire = null,
    trying = false,
    live = false,
    serial = 0,
    meter = null,
    train = 0,
    orb = 0,
    generation = 0;
  let returned = '';
  const delay = () => (probe ? Number(el('lag').value) : 0);
  const say = (s) => (el('advice').textContent = s);
  const colour = (mood, which) =>
    drawAvatar(
      el(which ? 'you' : 'me').getContext('2d'),
      faces[which ? (echo || lab ? side : 1 - side) : side],
      { mood, since: 0 },
      0.3,
      -1,
      true,
    );
  function pulse(out) {
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
      const bar = el(out ? 'out' : 'in');
      const width = bar.clientWidth - 6;
      bar.firstChild.animate(
        [
          { transform: 'translateX(0)', opacity: 1 },
          { transform: 'translateX(' + width + 'px)', opacity: 1 },
        ],
        { duration: Math.max(160, delay()), easing: 'ease-out' },
      );
    }
    colour(out ? 'smug' : 'bliss', !out);
    clearTimeout(orb);
    orb = setTimeout(() => {
      colour('focus', 0);
      colour('focus', 1);
    }, 430);
  }
  function row(out, text) {
    const line = document.createElement('div');
    const tag = document.createElement('b'),
      value = document.createElement('code');
    tag.textContent = out ? 'Sent' : 'Got';
    value.textContent = text;
    line.dataset.dir = out ? 'tx' : 'rx';
    line.append(tag, value);
    const list = el('wire-log');
    list.prepend(line);
    if (list.children.length > 40) list.lastChild.remove();
    list.scrollTop = 0;
    pulse(out);
  }
  function mark(n) {
    for (const [i, b] of [...el('hits').children].entries())
      b.setAttribute('aria-pressed', i === n ? 'true' : 'false');
  }
  function trace(result) {
    const { ms, median, spread, samples } = result;
    for (const [id, n] of [
      ['last', ms],
      ['median', median],
      ['range', spread],
    ])
      el(id).textContent = Math.round(n) + ' ms';
    const ctx = el('history').getContext('2d');
    ctx.clearRect(0, 0, 800, 128);
    const top = Math.max(25, ...samples) * 1.15;
    samples.forEach((n, i) => {
      const h = Math.max(3, (124 * n) / top);
      ctx.fillStyle = i === samples.length - 1 ? '#8ef0d4' : '#547cba';
      ctx.beginPath();
      ctx.roundRect(12 + i * 88, 126 - h, 65, h, 5);
      ctx.fill();
    });
    ctx.fillStyle = '#ffda8c';
    ctx.fillRect(0, 126 - (124 * median) / top, 800, 3);
    el('history').setAttribute(
      'aria-label',
      'Round trips in ms ' + samples.map(Math.round).join(', '),
    );
    say('The delay applies on both legs. The gold line follows the median.');
  }
  function receive(text) {
    row(false, text);
    if (echo) {
      say(
        text === returned
          ? 'Exact echo. Your message went through the Node listener.'
          : 'Another echo just arrived.',
      );
      return;
    }
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      return;
    }
    if (data?.kind === 'inspection') {
      say(
        data.clean
          ? 'Accepted. Only the fields below reached the game.'
          : 'Rejected. The server returned null.',
      );
      return;
    }
    if (data?.kind === 'tap') {
      mark(data.cell);
      say('The other player hit column ' + data.cell + '.');
      return;
    }
    if (data?.kind === 'pong') {
      if (!probe) {
        say('Reply ' + data.id + ' came only to this window.');
        return;
      }
      const measurement = meter?.reply(data, performance.now());
      if (measurement) trace(measurement);
      else say('No matching sample. Check reply and the pending map.');
    }
  }
  function send(text) {
    if (typeof text !== 'string') {
      say('Return a packet from ping first.');
      return;
    }
    if (!live) return;
    row(true, text);
    returned = text;
    wire.send(text);
  }
  function ping() {
    const message = probe ? meter?.ping(performance.now()) : { kind: 'ping', id: ++serial };
    send(JSON.stringify(message));
  }
  function go() {
    if (echo) send(el('payload').value);
    else if (lab) send(el('raw').value);
    else ping();
  }
  function update() {
    el('link').textContent = trying ? 'Opening…' : live ? 'Online' : 'Offline';
    el('link').dataset.state = live ? 'on' : 'off';
    el('desk').disabled = !live;
    el('toggle').textContent = trying ? 'Cancel' : live ? 'Disconnect' : 'Connect';
  }
  function leave(note) {
    generation++;
    trying = live = false;
    clearInterval(train);
    el('train').disabled = false;
    wire?.close();
    wire = null;
    update();
    say(note);
  }
  function enter() {
    if (live || trying) return leave('Closed locally. Connect to try another session.');
    const id = ++generation;
    trying = true;
    update();
    say('Waiting for open. If nothing happens, check the listener in link.js.');
    try {
      if (probe) meter = p.latency.meter();
      wire = cable(
        p.link.link,
        {
          open() {
            if (generation !== id) return;
            trying = false;
            live = true;
            update();
            say(
              echo
                ? 'Send a line. Compare the two newest entries.'
                : lab
                  ? 'Edit a packet and ask the server to inspect it.'
                  : 'Ping this connection, or tap a column and watch it light up in the other window.',
            );
          },
          text: (line) => {
            if (generation === id) receive(line);
          },
          error: () => {
            if (generation === id)
              say('Connection failed. Rebuild the preview to get a fresh server.');
          },
          close: (code, note) => {
            if (generation === id)
              leave('Closed (' + code + '). ' + (note || 'Reconnect or restart the preview.'));
          },
          busy: () => say('Send refused. Check readyState and bufferedAmount.'),
        },
        delay,
      );
    } catch (error) {
      leave(error.message);
    }
  }
  for (const [cell, tone] of pad.entries()) {
    const button = document.createElement('button');
    button.type = 'button';
    button.style.setProperty('--tone', tone);
    button.textContent = String(cell);
    button.onclick = () => {
      send(JSON.stringify({ kind: 'tap', cell }));
      say('Sent column ' + cell + '. Only the other window should light up.');
    };
    el('hits').append(button);
  }
  for (const [name, message] of demo) {
    const text = typeof message === 'string' ? message : JSON.stringify(message);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.onclick = () => {
      el('raw').value = text;
    };
    el('examples').append(button);
  }
  el('examples').firstChild.onclick();
  el('raw').onkeydown = (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) go();
  };
  el('payload').onkeydown = (e) => {
    if (e.key === 'Enter') go();
  };
  el('lag').oninput = () => (el('ms').textContent = delay() + ' ms');
  el('lag').oninput();
  el('hits').hidden = echo || lab;
  el('payload').hidden = !echo;
  el('peer').hidden = visitor || echo || lab;
  el('protocol').hidden = !lab;
  el('timing').hidden = el('train').hidden = el('delay').hidden = !probe;
  on('toggle', enter);
  on('go', go);
  on('peer', () => openPeer());
  on('train', () => {
    let left = 10;
    el('train').disabled = true;
    train = setInterval(() => {
      ping();
      if (!--left) {
        clearInterval(train);
        el('train').disabled = false;
      }
    }, 240);
  });
  colour('focus', 0);
  colour('focus', 1);
  say(
    visitor
      ? 'Player 2. Connect to join the first window.'
      : echo
        ? 'Connect to start a real WebSocket on this computer.'
        : lab
          ? 'The inspector runs your decoder in Node. Connect first.'
          : 'Connect both windows to the same build. Use Open player 2 here.',
  );
  window.addEventListener('pagehide', () => leave('Closed locally.'));
}
