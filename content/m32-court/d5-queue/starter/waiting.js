import { cable, openPeer, visitor, el, on } from './wire.js';
import { smallBoard, icon } from './tiny.js';
import './signals.css';
import './waiting.css';

const row = (title, id) => '<span>' + title + '</span><b id="' + id + '">–</b>';
function put(id, text) {
  el(id).textContent = text;
}
export function boot(step, p) {
  const seats = step <= 6;
  const root = el('root');
  root.className = 'station bench';
  root.innerHTML = `
    <header>
      <span id="link" data-state="off">Offline</span>
      <button id="toggle" class="start">Connect</button>
      ${seats && !visitor ? '<button id="peer">Open player 2</button>' : ''}
    </header>
    <fieldset id="desk" disabled>
      ${
        seats
          ? `<div id="call">
        <label>Name<input id="name" value="${visitor ? 'Perfect' : 'Master'}" maxlength="14" autocomplete="off"></label>
        <label>Room code<input id="code" placeholder="Public" maxlength="4" autocomplete="off"></label>
        <button id="join">Join</button>
      </div>`
          : `<div id="tally">
        <div>${row('Tick', 'tick')}</div><div>${row('Game', 'time')}</div><div>${row('Carry', 'carry')}</div>
      </div>`
      }
      <div id="sides">
        ${[0, 1]
          .map(
            (i) => `<article>
          <strong id="who${i}">Seat ${i ? 'B' : 'A'}</strong>
          <canvas id="face${i}" aria-hidden="true" width="240" height="240"></canvas>
          <canvas id="well${i}" aria-label="Seat ${i ? 'B' : 'A'}" role="img" width="240" height="480" hidden></canvas>
          ${
            seats
              ? ''
              : `<div class="figures">
            ${row('Sent', 'sent' + i)}${row('Blocked', 'blocked' + i)}${row('Incoming', 'coming' + i)}
            ${row('Queued', 'pending' + i)}${step >= 8 ? row('Ack', 'ack' + i) : ''}
          </div>`
          }
          <div class="label" id="what${i}"></div>
          ${
            seats
              ? ''
              : `<button id="drop${i}">Drop ${i ? 'B' : 'A'}</button>
            ${step >= 8 ? `<button id="dup${i}">Repeat #0</button>` : ''}`
          }
        </article>`,
          )
          .join('')}
      </div>
      ${
        seats
          ? `<div class="station-row">
        <b id="place"></b>
        ${step === 6 ? `<select id="rule" aria-label="Rules"><option>Duel</option><option>Zone</option><option>Crossfire</option></select><button class="start" id="ready">Ready</button>` : ''}
        <button id="leave">Leave</button>
      </div>`
          : `<div class="station-row" id="times">
        ${[5, 20, 95, 500].map((t) => `<button type="button" data-ms="${t}">+${t} ms</button>`).join('')}
        <button id="reset">Reset</button>
      </div>`
      }
    </fieldset>
    <div id="advice" role="status"></div>
    ${step === 9 ? `<details id="source"><summary>Public packet</summary><pre id="json"></pre></details>` : ''}
  `;
  let wire = null,
    generation = 0,
    connected = false,
    agreed = false;
  const say = (text) => put('advice', text);
  const send = (data) => wire?.send(JSON.stringify(data));
  function lobby(data) {
    const paired = data.players.length === 2;
    const locked = data.phase === 'live';
    const inLine = data.place > 0;
    const here = data.seat >= 0;
    agreed = !!data.players[data.seat]?.ready;
    for (let i = 0; i < 2; i++) {
      const user = data.players[i];
      put('who' + i, (user?.name ?? 'Seat ' + (i ? 'B' : 'A')) + (data.seat === i ? ' · you' : ''));
      el('face' + i).style.opacity = user ? 1 : 0.38;
      const ok = step === 5 ? paired : user?.ready;
      put('what' + i, ok ? (step === 5 ? 'Paired' : 'Ready') : user ? 'Deciding' : 'Empty');
      icon('face' + i, i ? 'perfect' : 'master', ok ? 'bliss' : user ? 'smug' : 'idle');
    }
    put(
      'place',
      inLine
        ? 'Waiting · #' + data.place
        : paired
          ? locked
            ? 'Live'
            : step === 5
              ? 'Paired'
              : 'Together'
          : data.waiting + ' waiting',
    );
    for (const k of ['name', 'code', 'join']) el(k).disabled = inLine || paired;
    el('leave').disabled = !here && !inLine;
    if (step === 6) {
      el('rule').disabled = !here || locked || data.seat !== 0;
      el('rule').value = data.rule ?? 'Duel';
      el('ready').disabled = !here || locked;
      put('ready', agreed ? 'Unready' : 'Ready');
    }
    say(
      !paired
        ? inLine
          ? 'Join from player 2 with the same code. Both can leave the code blank for public play.'
          : 'Join both windows. Names use 2–14 letters, digits or underscores. Codes are four letters or digits.'
        : !here
          ? 'Both seats are taken. This bench supports one pair at a time.'
          : locked
            ? 'Both players confirmed ' +
              data.rule +
              '. The round can now start. Leave to run the experiment again.'
            : step === 5
              ? 'Paired. Leave and repeat with a different code.'
              : 'The first player sets the rules. A change should clear both ready flags.',
    );
  }
  function test(data) {
    if (!data.players?.length) {
      say('Complete round to create both games.');
      return;
    }
    for (const k of ['tick', 'time', 'carry']) put(k, data[k] + (k === 'tick' ? '' : ' ms'));
    data.players.forEach((player, i) => {
      const {
        picture: picture,
        ack,
        last,
        piece,
        row,
        col,
        queued,
        sent,
        blocked,
        incoming,
      } = player;
      put('sent' + i, sent);
      put('blocked' + i, blocked);
      put('coming' + i, incoming);
      put('pending' + i, queued);
      if (step >= 8) {
        put('ack' + i, ack);
        put('dup' + i, 'Repeat #' + last);
        el('dup' + i).disabled = !last;
      }
      const lines = picture && p.snapshot.unpack(picture.grid);
      const active = picture && p.snapshot.pose(picture.piece);
      if (Array.isArray(lines) && lines.length) {
        el('face' + i).hidden = true;
        el('well' + i).hidden = false;
        smallBoard(el('well' + i), lines, active);
        el('well' + i).setAttribute(
          'aria-label',
          (i ? 'B' : 'A') + ' · ' + picture.lines + ' lines · ' + picture.placed + ' locks',
        );
      } else
        icon('face' + i, i ? 'perfect' : 'master', incoming ? 'stun' : sent ? 'smug' : 'focus');
      put('what' + i, piece + ' · row ' + row + ' · col ' + col);
    });
    if (step === 9) {
      const packet = data.players[0].picture;
      const text = JSON.stringify(packet);
      el('source').firstElementChild.textContent = packet
        ? 'Seat A · ' + new TextEncoder().encode(text).length + ' bytes'
        : 'Complete picture to send a board.';
      put('json', packet ? JSON.stringify(packet, null, 2) : '');
    }
    say(data.note);
  }
  function leave(note) {
    generation++;
    wire?.close();
    wire = null;
    connected = false;
    el('desk').disabled = true;
    el('link').dataset.state = 'off';
    put('link', 'Offline');
    put('toggle', 'Connect');
    say(note);
  }
  on('toggle', () => {
    if (wire) {
      leave('Disconnected.');
      return;
    }
    const rev = ++generation;
    put('link', 'Opening…');
    put('toggle', 'Cancel');
    wire = cable(p.link.link, {
      open() {
        if (rev === generation) {
          connected = true;
          el('link').dataset.state = 'on';
          put('link', 'Online');
          put('toggle', 'Disconnect');
          el('desk').disabled = false;
        }
      },
      text: (line) => {
        if (rev === generation) (seats ? lobby : test)(JSON.parse(line));
      },
      close: (code, reason) => {
        if (rev === generation)
          leave(reason || 'Server closed (' + code + '). Restart the preview if it expired.');
      },
    });
  });
  if (seats) {
    if (el('peer')) on('peer', () => openPeer());
    on('join', () => {
      const data = { kind: 'join', name: el('name').value, code: el('code').value };
      if (!p.protocol.decode(JSON.stringify(data)))
        return say('Check the name and code before joining.');
      send(data);
    });
    if (step === 6) {
      on('ready', () => send({ kind: 'ready', value: !agreed }));
      el('rule').onchange = () => send({ kind: 'rule', value: el('rule').value });
    }
    on('leave', () => send({ kind: 'leave' }));
    lobby({ players: [], waiting: 0, place: 0, seat: -1 });
  } else {
    for (let i = 0; i < 2; i++) {
      icon('face' + i, i ? 'perfect' : 'master');
      on('drop' + i, () => send({ do: 'drop', side: i }));
      if (step >= 8) on('dup' + i, () => send({ do: 'drop', side: i, repeat: true }));
    }
    document.querySelectorAll('[data-ms]').forEach((b) => {
      b.onclick = () => send({ do: 'tick', dt: +b.dataset.ms });
    });
    on('reset', () => send({ do: 'reset' }));
  }
  say(
    seats
      ? 'Connect and join in both windows.'
      : 'Connect to step through a server simulation. Queue a drop for each seat.',
  );
  window.addEventListener('pagehide', () => {
    if (connected) leave('Closed.');
  });
}
