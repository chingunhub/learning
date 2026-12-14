// Watch messages travelling between a browser and its workers.
// Job identity, search decisions, dispatch and lifetimes come from the drills.
import { cast } from './rivals/choose.js';
import { drawAvatar } from '@blockfall/art';
import { names, $ } from './src/desk.js';
import { control } from './src/pilot.js';
import { roster } from './src/roster.js';
import { spawn } from './src/spawn.js';
import { prepare } from './src/rehearse.js';
import './src/bench.css';

const scenarios = ['Opening', 'T triple', 'Perfect'];
const roles = ['Pass a message', 'Dispatch by hand', 'Measure the gap'];
const explain = [
  'The worker receives a copy. Hold the reply for a moment, then take over before it arrives.',
  'Queue seven requests. Send several before returning the newest reply. Take Master’s seat to invalidate its ticket.',
  'Repeat the same 21 decisions. Each bar spans two animation callbacks, including worker startup. Try the main thread first.',
];
const opts = (values) =>
  values.map((name, i) => '<option value="' + i + '">' + name + '</option>').join('');

export function open(n, { jobs, queue, pool }) {
  const pick = n === 17,
    manual = n === 18;
  const ui = $('root');
  ui.className = 'lab-bench';
  const form = pick
    ? `<select id="seat" aria-label="Bot">${opts(cast.map((s) => names[s]))}</select>
    <select id="wait" aria-label="Delivery delay">${opts(['No hold', 'Hold 1 s', 'Hold 3 s'])}</select>`
    : manual
      ? '<button id="send">Send next</button><button id="serve">Deliver newest</button>'
      : '<select id="count" aria-label="Worker count">' +
        opts(['Main thread', '1 worker', '2 workers', '3 workers', '4 workers']) +
        '</select>';
  ui.innerHTML = `<main><header><b>${roles[n - 17]}</b><button id="clear">Reset</button></header>
    <p>${explain[n - 17]}</p>
    <div class="bench-tools">${form}
      <button class="primary" id="run">${pick ? 'Send' : manual ? 'Add jobs' : 'Run'}</button>
      ${n < 19 ? '<button id="owner">Take over</button>' : ''}
    </div>
    <section id="seats"></section><output id="result" aria-live="polite"></output>
    <canvas id="gaps" role="img" hidden></canvas><ol id="history"></ol>
    <small id="note"></small>
  </main>`;
  let seats = [],
    worker,
    active,
    done,
    stamp = 0,
    epoch = 0,
    backlog,
    ready,
    timer,
    sequence = 0;
  let lastRun = 0;
  const chosen = () => (pick ? seats[Number($('seat').value)] : seats[0]);
  const status = (text) => {
    $('result').textContent = text;
  };
  function row(seat, desc, mood = 'idle') {
    const el = $(seat.id);
    el.querySelector('span').textContent = desc;
    const ctx = el.querySelector('canvas').getContext('2d');
    drawAvatar(ctx, seat.face, { mood, since: 0 }, 0.4, 1, true);
  }
  function record(message) {
    const li = document.createElement('li');
    li.textContent = message;
    if ($('history').children.length >= 6) $('history').lastChild.remove();
    $('history').prepend(li);
  }
  function stop() {
    epoch++;
    worker?.terminate();
    worker = null;
    active?.stop();
    active = null;
    clearTimeout(timer);
    clearTimeout(done);
  }
  function failure(error) {
    stop();
    status('Stopped · ' + (error?.message || 'Check the worker and try Reset.'));
    $('run').disabled = false;
    if (!pick && !manual) $('count').disabled = false;
  }
  function rows() {
    const list = pick ? [chosen()] : seats;
    $('seats').innerHTML = list
      .map(
        (s) => `<div id="${s.id}">
      <canvas aria-hidden="true" width="128" height="128"></canvas>
      <b>${names[s.face]}</b><span></span>
    </div>`,
      )
      .join('');
    list.forEach((s) => row(s, 'Ready'));
  }
  function reset() {
    stop();
    ready = [];
    sequence = 0;
    lastRun = 0;
    seats = roster(
      cast.map((face) => ({ face, id: face })),
      4,
    ).seats;
    rows();
    $('history').replaceChildren();
    $('gaps').hidden = true;
    $('run').disabled = false;
    if (n < 19) $('owner').textContent = 'Take over';
    if (manual) {
      backlog = queue.queue();
      $('send').disabled = $('serve').disabled = true;
    }
    if (!manual && !pick) {
      $('count').disabled = false;
      $('note').textContent =
        'Hardware hint ' +
        (navigator.hardwareConcurrency ?? 'unavailable') +
        ' · suggestion ' +
        pool.poolSize(navigator.hardwareConcurrency) +
        ' · ' +
        scenarios.join(' / ');
    }
    status(
      pick
        ? 'Send a position to its own worker.'
        : manual
          ? 'The waiting list is empty.'
          : 'Choose a lane count, then Run.',
    );
  }
  function single() {
    stop();
    const seq = epoch;
    const seat = chosen();
    if (seat.human) {
      status('Hand back control first.');
      return;
    }
    const job = jobs.request(seat, ++stamp);
    if (!job) {
      status('Return a job from request first.');
      return;
    }
    worker = spawn();
    worker.onerror = failure;
    worker.onmessage = ({ data }) => {
      if (seq !== epoch) return;
      clearTimeout(done);
      const delay = [0, 1000, 3000][Number($('wait').value)];
      const deliver = () => {
        if (seq !== epoch) return;
        const ok = jobs.current(seat, job, data);
        const reason = data?.pick?.moves?.join(' → ') ?? 'No route';
        status(
          (ok ? 'Accepted' : 'Discarded') +
            ' · ticket ' +
            job.ticket +
            ' · sent v' +
            job.version +
            ' · live v' +
            seat.version,
        );
        row(seat, seat.human ? 'You' : ok ? reason : 'Try again', ok ? 'bliss' : 'stun');
        if (data) record('Worker · ' + reason);
        worker?.terminate();
        worker = null;
        $('run').disabled = false;
      };
      status('Reply in transit · ' + delay + ' ms');
      timer = setTimeout(deliver, delay);
    };
    worker.postMessage(job);
    done = setTimeout(
      () => failure(new Error('No reply yet. Check listen() and postMessage.')),
      7000,
    );
    row(seat, 'v' + seat.version + ' · thinking', 'focus');
    status('Sent · ' + JSON.stringify(job).length + ' JSON characters');
    $('run').disabled = true;
  }
  function offer() {
    if (!backlog?.ask) {
      status('Return the three queue methods first.');
      return;
    }
    for (const s of seats) {
      if (s.human || s.last) continue;
      backlog.ask(s);
      if (!s.offered) row(s, 'Waiting', 'focus');
      s.offered = true;
    }
    $('send').disabled = false;
    status('Jobs offered. Repeated requests should share a slot.');
  }
  function send() {
    const job = backlog?.next?.();
    if (!job) {
      status('No unsent jobs.');
      $('send').disabled = true;
      return;
    }
    if (!worker) {
      worker = spawn();
      worker.onerror = failure;
      worker.onmessage = ({ data }) => {
        if (!data) return;
        ready.push(data);
        $('serve').disabled = false;
        status(ready.length + ' held · newest ' + names[data.id]);
      };
    }
    worker.postMessage(job);
    const s = seats.find((s) => s.id === job.id);
    if (s) row(s, 'Sent #' + job.ticket, 'focus');
    status('Thinking · ' + names[job.id]);
  }
  function serve() {
    const reply = ready.pop();
    if (!reply) return;
    const s = seats.find((s) => s.id === reply.id);
    const ok = backlog.finish(reply);
    if (ok) {
      s.last = backlog.ask(s);
      row(s, s.last?.moves?.length + ' moves', 'win');
    }
    record((ok ? 'Accepted' : 'Discarded') + ' · ' + names[reply.id] + ' #' + reply.ticket);
    status(ready.length ? 'Next · ' + names[ready.at(-1).id] : 'No replies held.');
    $('serve').disabled = !ready.length;
  }
  function trace(gaps) {
    const canvas = $('gaps');
    canvas.hidden = false;
    const w = canvas.clientWidth,
      h = 48;
    canvas.width = w * 2;
    canvas.height = h * 2;
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    const total = Math.max(
      1,
      gaps.reduce((a, b) => a + b, 0),
    );
    const x = (ms) => (ms * (w - 4)) / total + 2;
    let t = 0;
    ctx.fillStyle = '#11213b';
    ctx.fillRect(0, 0, w, h);
    for (const dt of gaps) {
      ctx.fillStyle = dt > 34 ? '#ffac85' : '#8fead7';
      ctx.fillRect(x(t) + 1, 6, Math.max(1, x(dt) - 4), 15);
      t += dt;
    }
    ctx.fillStyle = '#becdeb';
    ctx.font = '12px system-ui';
    ctx.fillText('0 ms', 3, 39);
    ctx.textAlign = 'right';
    ctx.fillText(Math.round(total) + ' ms', w - 3, 39);
    ctx.fillStyle = '#ffb998';
    ctx.textAlign = 'center';
    ctx.fillText('Orange over 34 ms', w / 2, 39);
    canvas.setAttribute(
      'aria-label',
      'Gaps in milliseconds · ' + gaps.map((d) => Math.round(d)).join(', '),
    );
  }
  function measure() {
    stop();
    const seq = epoch;
    const size = Number($('count').value);
    $('run').disabled = $('count').disabled = true;
    $('gaps').hidden = true;
    let start, previous;
    const gaps = [];
    let round = 0;
    sequence = 0;
    function load() {
      seats = roster(
        cast.map((face) => ({ face, id: face })),
        4,
      ).seats;
      for (const seat of seats) {
        if (round) prepare(seat.game, scenarios[round]);
        row(seat, scenarios[round], 'focus');
      }
    }
    function loop() {
      if (epoch !== seq) return;
      const now = performance.now();
      if (!start) {
        previous = start = now;
        if (size) active = pool.createPool(size, spawn, failure);
        if (epoch !== seq) return;
        if (size && !active?.ask) {
          failure(new Error('Return ask and stop from createPool first.'));
          return;
        }
        load();
      } else {
        gaps.push(now - previous);
        previous = now;
      }
      if (round === 3) {
        const wall = Math.round(now - start),
          peak = Math.round(Math.max(...gaps));
        const change = lastRun
          ? ' · ' + (peak - lastRun > 0 ? '+' : '') + (peak - lastRun) + ' ms vs last peak'
          : '';
        lastRun = peak;
        const name = $('count').selectedOptions[0].textContent;
        trace(gaps);
        record(name + ' · ' + wall + ' ms total · ' + peak + ' ms peak gap');
        status('21 decisions' + change);
        $('note').textContent =
          gaps.filter((n) => n > 34).length +
          ' frame intervals over 34 ms out of ' +
          gaps.length +
          '. Repeat to check for noise.';
        $('run').disabled = $('count').disabled = false;
        stop();
        return;
      }
      for (const seat of seats) {
        if (seat.complete) continue;
        const plan = size ? active.ask(seat) : jobs.answer(jobs.request(seat, ++stamp)).pick;
        if (plan === undefined) continue;
        seat.complete = true;
        sequence++;
        row(seat, plan?.reason ?? 'No route', plan ? 'win' : 'stun');
      }
      status(sequence + ' / 21 decisions');
      if (seats.every((s) => s.complete) && ++round < 3) load();
      requestAnimationFrame(loop);
    }
    done = setTimeout(() => failure(new Error('The pool stopped making progress.')), 16000);
    requestAnimationFrame(loop);
  }
  if (n < 19)
    $('owner').onclick = () => {
      const seat = chosen();
      control(seat, !seat.human);
      $('owner').textContent = seat.human ? 'Hand back' : 'Take over';
      row(seat, (seat.human ? 'You' : 'CPU') + ' · v' + seat.version, 'smug');
      seat.last = null;
      seat.offered = false;
      if (manual && !seat.human) offer();
    };
  if (pick) {
    $('seat').onchange = reset;
    $('wait').value = '2';
  }
  if (manual) {
    $('send').onclick = send;
    $('serve').onclick = serve;
  }
  $('run').onclick = pick ? single : manual ? offer : measure;
  $('clear').onclick = reset;
  window.addEventListener('pagehide', stop);
  reset();
}
