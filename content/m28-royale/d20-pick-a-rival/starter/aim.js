// A frozen multiplayer position. Compare policies before a live match.
import { drawAvatar } from '@blockfall/art';
import { roster } from './src/roster.js';
import { $, names } from './src/desk.js';
import { cast } from './rivals/choose.js';
import { receive } from './src/settle.js';
import { waiting } from './src/packets.js';
import './src/bench.css';
import { modes } from './src/modes.js';

export function open(n, { target }) {
  const root = $('root');
  root.className = 'lab-bench';
  root.innerHTML = `<main>
    <header><b>Next opponent</b><button id="clear">Reset</button></header>
    <p>Compare the same seven seats. Pin a rival or change policy. Totals move only when you press the controls.</p>
    <div class="bench-tools"><select id="profile" aria-label="Your seat">${cast.map((f, i) => '<option value="' + i + '">' + names[f] + '</option>').join('')}</select>
      <select id="policy" aria-label="Policy">${modes}</select><button id="advance">+3 drops</button></div>
    <div id="network"></div>
    <output id="result"></output>
    <div class="bench-tools"><button id="out">Eliminate target</button><button id="unpin">Unpin</button></div>
    <small id="note"></small>
  </main>`;
  let seats;
  function update() {
    const i = Number($('profile').value),
      me = seats[i];
    me.mode = $('policy').value;
    const aim = target.aim(seats, i),
      rival = seats[aim];
    seats.forEach((s, j) => {
      const el = $(s.id);
      const source = waiting(me.pending.filter((p) => p.from === s.id));
      el.setAttribute('aria-pressed', String(j === aim));
      el.disabled = i === j || s.game.over;
      el.querySelector('b').textContent =
        names[s.face] + (s.game.over ? ' · out' : i === j ? ' · you' : '');
      el.querySelector('span').textContent = s.game.over
        ? '–'
        : s.stats.sent +
          ' sent · ' +
          waiting(s.pending) +
          ' in' +
          (source ? ' · ' + source + ' to you' : '');
      drawAvatar(
        el.querySelector('canvas').getContext('2d'),
        s.face,
        { since: 0, mood: j === i ? 'smug' : j === aim ? 'stun' : 'idle' },
        0.4,
        1,
        true,
      );
      $('profile').options[j].disabled = s.game.over;
    });
    $('out').disabled = !rival;
    $('unpin').disabled = !me.pin;
    $('result').textContent = rival
      ? names[me.face] + ' → ' + names[rival.face] + (me.pin === rival.id ? ' · pinned' : '')
      : 'No target';
    $('note').textContent =
      me.placed +
      ' pieces placed. Click a rival to pin them. Return counts their pending rows in your queue.';
  }
  function reset() {
    seats = roster(
      cast.map((face) => ({ face, id: face })),
      4,
    ).seats;
    $('profile').value = '0';
    $('policy').value = 'cycle';
    $('network').innerHTML = seats
      .map(
        (s) =>
          `<button id="${s.id}" type="button"><canvas width="96" height="96" aria-hidden="true"></canvas><div><b></b><span></span></div></button>`,
      )
      .join('');
    seats.forEach((seat, i) => {
      seat.stats.sent = [12, 22, 36, 38, 9, 18, 28][i];
      receive(seat, seats[(i + 2) % 7].id, [5, 8, 2, 5, 3, 0, 4][i], 0);
      $(seat.id).onclick = () => {
        seats[Number($('profile').value)].pin = seat.id;
        update();
      };
    });
    receive(seats[0], seats[4].id, 7, 0);
    update();
  }
  $('advance').onclick = () => {
    seats[Number($('profile').value)].placed += 3;
    update();
  };
  $('unpin').onclick = () => {
    seats[Number($('profile').value)].pin = null;
    update();
  };
  $('out').onclick = () => {
    const i = Number($('profile').value),
      j = target.aim(seats, i);
    if (seats[j] && i !== j) seats[j].game.over = true;
    update();
  };
  $('profile').onchange = $('policy').onchange = update;
  $('clear').onclick = reset;
  reset();
}
