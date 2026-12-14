// Freeze the match between locks. Every rehearsal uses the same landing
// events as live play. Only your modules decide power, debt and deliveries.
import { desk, $, seed } from './src/desk.js';
import { field, act, install } from './src/field.js';
import { card, time } from './src/card.js';
import { prepare, shotsList } from './src/rehearse.js';
import { show, animate } from './src/show.js';
import './exchange.css';

export function open(step, { power, garbage, packets, settle, frame }) {
  const pair = step === 8;
  const tests = shotsList.map((name) => '<option>' + name + '</option>').join('');
  const controls = desk({
    nav: `<select id="a" aria-label="First lock">${tests}</select>${pair ? '<select id="b" aria-label="Second lock">' + tests + '</select>' : ''}`,
    boards: `<canvas class="card" id="first" role="img"></canvas>${pair ? '<canvas class="card" id="second" role="img"></canvas>' : ''}`,
    options: `<label>Previous B2B<input id="chain" type="number" value="0" min="0" max="30"></label>
      <label>Previous combo<input id="combo" type="number" value="0" min="0" max="30"></label>
      ${step >= 6 ? '<label>Already incoming<input id="debt" type="number" min="0" max="26" value="' + (pair ? 0 : 6) + '"></label>' : ''}`,
    extra: `<div id="clockbar" ${packets ? '' : 'hidden'}><button id="advance">+750 ms</button><button id="incoming">Queue 3</button>${pair ? '<label><input type="checkbox" id="reverse">Reverse</label>' : ''}</div>
      <div id="packet-list" ${packets ? '' : 'hidden'}></div>`,
    help: 'Time advances only with +750 ms. Space locks one piece on each board. Change the rehearsal or the previous streaks to restart.',
    training: true,
  });
  const names = pair ? ['Master', 'Counter'] : ['Master'];
  const number = (id) => Math.max(0, Math.trunc(Number($(id)?.value) || 0));
  const canvases = [$('first'), $('second')];
  const methods = [$('a'), $('b')];
  $('stage').classList.toggle('two', pair);
  $('strip').hidden = true;
  $('pause').textContent = pair ? 'Lock both' : 'Lock';
  $('a').value = step === 6 ? 'T double' : step === 7 ? 'Quiet' : 'Four';
  if (pair) $('b').value = 'T triple';
  let seats, ms, previous, turns, summary;
  function incoming(i, n) {
    const seat = seats[i];
    if (!n) return;
    if (settle) settle.receive(seat, 'Practice', n, ms);
    else {
      const first = Math.min(n, 3);
      seat.pending.push({ from: 'A', gap: 2, lines: first, at: ms + 750 });
      if (n > first) seat.pending.push({ from: 'B', gap: 8, lines: n - first, at: ms + 750 });
    }
  }

  function report() {
    $('packet-list').replaceChildren();
    for (const seat of seats) {
      const row = document.createElement('div');
      const label = document.createElement('span');
      label.textContent =
        (pair ? seat.id : 'Queued') + ' · ' + (packets?.waiting(seat.pending) ?? 0);
      row.append(label);
      for (const packet of seat.pending.slice(0, 6)) {
        const chip = document.createElement('span');
        const ready = packet.at <= ms;
        chip.className = ready ? 'ready' : 'flying';
        chip.textContent = packet.lines + ' @ ' + packet.gap;
        chip.title = packet.from + ' · ' + (ready ? 'ready' : packet.at - ms + ' ms left');
        row.append(chip);
      }
      $('packet-list').append(row);
    }
    controls.notice(summary);
  }
  function reset() {
    ms = turns = 0;
    previous = performance.now();
    seats = names.map((name, i) => {
      const seat = settle
        ? settle.player(name, seed())
        : { id: name, game: field(seed()), pending: [] };
      prepare(seat.game, methods[i].value, number('chain'), number('combo'));
      return { ...seat, fx: show(), receipt: null };
    });
    if (packets) for (const i of seats.keys()) incoming(i, number('debt'));
    summary = pair
      ? 'Predict both queues before locking.'
      : packets
        ? 'Rows @ gap · orange means ready to rise.'
        : 'Predict the outgoing lines, then lock.';
    $('pause').disabled = false;
    report();
    draw(0);
  }
  function lock() {
    if ($('pause').disabled) return;
    controls.enable();
    controls.focus();
    const moves = seats
      .map((s, i) => {
        const note = act(s.game, ' ');
        if (!note) return null;
        animate(s.fx, s.game, 0, note);
        controls.sound.hit(note, pair ? 0.6 : 1);
        s.power = power.power(note);
        return { from: i, to: 1 - i, note };
      })
      .filter(Boolean);
    if (pair) {
      const results = frame.frame(seats, $('reverse').checked ? moves.reverse() : moves, ms);
      for (const result of results) seats[result.from].receipt = result;
      const end = frame.verdict(seats);
      summary = end
        ? end.winner
          ? end.winner + ' wins'
          : 'Draw'
        : 'Both locks at ' + ms + ' ms · incoming travels for 750 ms.';
      if (end) $('pause').disabled = true;
    } else {
      const s = seats[0];
      const note = moves[0]?.note;
      if (!note) return;
      const amount = s.power.total;
      if (settle) s.receipt = settle.settle(s, note, ms);
      else if (packets) {
        const cut = packets.cancel(s.pending, amount);
        s.pending = cut.pending;
        let rise = 0;
        if (!note.rows) {
          const due = packets.collect(s.pending, ms);
          s.pending = due.pending;
          rise = due.holes.length;
          if (rise) install(s.game, garbage.raise(s.game.grid, due.holes));
        }
        s.receipt = { outgoing: cut.outgoing, cancelled: cut.cancelled, rise };
      }
      summary = s.game.over
        ? 'Top out · reset to try again'
        : s.receipt
          ? 'Power ' +
            amount +
            ' · cancelled ' +
            s.receipt.cancelled +
            ' · sent ' +
            s.receipt.outgoing +
            ' · rose ' +
            s.receipt.rise
          : 'Base ' +
            s.power.base +
            ' + combo ' +
            s.power.extra +
            ' + charge ' +
            s.power.charge +
            ' = ' +
            amount;
      if (s.game.over) $('pause').disabled = true;
    }
    turns++;
    report();
    draw(0);
  }
  function draw(dt) {
    const prefs = controls.prefs();
    let hot = 0;
    seats.forEach((s, i) => {
      const note = s.fx.note;
      animate(s.fx, s.game, dt);
      hot = Math.max(hot, s.fx.heat);
      const p = s.power;
      const r = s.receipt;
      const incoming = packets?.waiting(s.pending) ?? 0;
      const amount = r?.sent ?? r?.outgoing ?? p?.total;
      card(canvases[i], s.game, s.fx, {
        ...prefs,
        face: i ? 'counter' : 'master',
        color: i ? '#ffd491' : '#83f4d3',
        heading: pair ? s.id : turns ? 'Turn ' + turns : methods[i].value,
        subtitle: step === 5 ? 'Attack power' : time(ms, 2) + ' · ' + incoming + ' waiting',
        clock: amount == null ? '?' : amount + ' sent',
        incoming,
        short: amount == null ? '?' : '+' + amount,
        detail: r?.rise
          ? 'Raised ' + r.rise + ' rows'
          : r?.cancelled
            ? 'Blocked ' + r.cancelled
            : incoming + ' incoming',
        left: [
          ['LINES', s.game.lines],
          ['SCORE', s.game.score],
        ],
        right: packets
          ? [
              ['POWER', p?.total ?? '—'],
              ['BLOCKED', r?.cancelled ?? '—'],
              ['RISE', r?.rise ?? '—'],
            ]
          : [
              ['BASE', p?.base ?? '—'],
              ['COMBO', p?.extra ?? '—'],
              ['CHARGE', p?.charge ?? '—'],
            ],
        message: note && !note.rows ? 'Quiet lock' : null,
        hint: !note
          ? methods[i].value + ' · ready to lock'
          : note.type +
            ' · ' +
            note.rows +
            (note.rows === 1 ? ' line' : ' lines') +
            (note.spin === 'none' ? '' : ' · ' + note.spin + ' spin'),
      });
    });
    controls.sky(seats[0].fx.time, hot, prefs.still);
  }
  for (const id of ['a', 'b', 'seed', 'chain', 'combo', 'debt']) if ($(id)) $(id).onchange = reset;
  if (packets) {
    $('advance').onclick = () => {
      ms += 750;
      summary = 'At ' + ms + ' ms · orange packets can rise on a quiet lock.';
      report();
      controls.focus();
    };
    $('incoming').onclick = () => {
      incoming(0, 3);
      summary = 'Three more rows queued for Master.';
      report();
      controls.focus();
    };
  }
  $('pause').onclick = lock;
  $('reset').onclick = () => {
    reset();
    controls.focus();
  };
  controls.press = (key) => {
    if (key === ' ') lock();
  };
  reset();
  function loop(now) {
    if (now - previous >= 32) {
      draw(Math.min(80, now - previous));
      previous = now;
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
