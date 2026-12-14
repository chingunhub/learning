// Drawing stays on the browser's animation clock. Every board starts with a
// snapshot. A prediction can replace a few draw fields, never the real totals.
import { desk, $ } from './modes/desk.js';
import { time } from './modes/card.js';
import { drawSeat, theatre, relay, handle } from './modes/matchView.js';
import { animate } from './modes/show.js';
import { icon } from './tiny.js';
import { visitor, openPeer } from './wire.js';
import './live.css';

export function label(id, value) {
  const text = String(value);
  if ($(id).textContent !== text) $(id).textContent = text;
}

const seats = [0, 1];
const faces = ['master', 'perfect'];
const small = (key, name) => '<div><span>' + name + '</span><b id="' + key + '">–</b></div>';

export function screen(step, modules) {
  const ui = desk({
    online: true,
    nav: `<span id="signal">Offline</span>
      <button id="connect">Connect</button>
      <button id="peer">Open player 2</button>
      <button id="focus" hidden>Both wells</button>
      <button id="network" hidden>Network</button>`,
    boards: `<canvas id="left" class="card" role="img" hidden></canvas>
      <canvas id="right" class="card" role="img" hidden></canvas>
      <section id="home">
        <div id="intro">
          <small id="group">Multiplayer lab</small>
          <h1 id="title">Find a duel</h1>
        </div>
        <div id="extras"></div>
        <div id="players">${seats
          .map(
            (i) => `<div>
          <canvas id="actor${i}" width="250" height="250" aria-hidden="true"></canvas>
          <b id="user${i}"></b><span id="status${i}"></span>
        </div>`,
          )
          .join('')}<i>vs</i></div>
        <form id="arrival">
          <label>Name<input id="name" value="${visitor ? 'Perfect' : 'Master'}" maxlength="14" autocomplete="off"></label>
          <label>Code<input id="code" placeholder="Public" maxlength="4" autocomplete="off"></label>
          <button class="primary" id="join">Join queue</button>
        </form>
        <div id="votes" hidden>
          <select id="rule" aria-label="Game rules"><option>Duel</option><option>Zone</option><option>Crossfire</option></select>
          <button id="ready" class="primary">Ready</button>
        </div>
        <p id="prompt"></p>
        <div id="list" hidden></div>
      </section>`,
    strip: '<button data-input="v" id="zone">Zone</button>',
    extra: `<canvas id="relay" role="img" hidden></canvas>
      <div id="lower"></div>
      <div id="connection" hidden>
        <div id="numbers">${small('clock', 'Tick') + small('tx', 'Sent') + small('rx', 'Received') + small('ack', 'Applied')}</div>
        <label id="delay">One way <input id="lag" min="0" max="400" step="20" value="0" type="range"><b id="delay-ms">0 ms</b></label>
        <div id="diagnose"><span id="waiting"></span><label id="guess" hidden><input type="checkbox" checked id="predict"> Predict</label></div>
        <div id="events" hidden></div>
        <div id="recovery"></div>
      </div>
      <div id="after"></div>
      <button id="leave" hidden>Leave room</button>`,
    options:
      '<label>Opponent skin<select id="other"><option value="tiles">Crystal</option><option value="film">Bubbles</option></select></label>',
    help: 'The round continues while this panel is open. Crossfire starts both players one hard drop from four lines. Press V to use the Zone when charged.',
  });
  $('root').classList.add('net');
  const canvases = [$('left'), $('right')];
  const snap = modules.snapshot;
  let fx = theatre(2),
    state,
    baseline = [],
    focused = false,
    board = [],
    movie = 0;
  let stats = false,
    earlier = null,
    now = 0,
    animation,
    played = 0;
  const delay = () => Number($('lag').value);
  $('lag').oninput = () => label('delay-ms', delay() + ' ms');
  $('name').oninput = () => label(visitor ? 'user1' : 'user0', $('name').value || 'You');
  $('peer').onclick = () => openPeer(state?.boards ? 3 : 2);
  $('guess').hidden = step < 12;
  $('events').hidden = step < 13;

  function signal(online, opening) {
    label('signal', opening ? 'Joining…' : online ? 'Online' : 'Offline');
    $('signal').dataset.on = online;
    label('connect', opening ? 'Cancel' : online ? 'Disconnect' : 'Connect');
    $('join').disabled = opening;
  }
  function place() {
    const live = !!state?.boards;
    const me = state?.seat ?? -1;
    const seated = me !== -1;
    const action = live && state.phase === 'live' && seated;
    $('home').hidden = live;
    $('stage').classList.toggle('pair', live && (!focused || !seated));
    $('stage').classList.toggle('at-home', !live);
    $('strip').hidden = !action;
    $('zone').hidden = state?.rule !== 'Zone';
    $('leave').hidden = !state || state.phase === 'idle';
    label(
      'leave',
      live && state.phase === 'live' && ui.armed
        ? step >= 16
          ? 'Confirm concede'
          : 'Confirm leave'
        : live && state.phase === 'result'
          ? 'Back to lobby'
          : live && !seated
            ? 'Stop watching'
            : live
              ? step >= 16
                ? 'Concede'
                : 'Leave match'
              : state?.phase === 'queue'
                ? 'Cancel search'
                : 'Leave room',
    );
    $('relay').hidden = !live;
    $('focus').hidden = !live || !seated;
    label('focus', focused ? 'Both wells' : 'My well');
    $('focus').setAttribute('aria-pressed', String(focused));
    $('network').hidden = !live || !!state?.review;
    if (state?.review) {
      $('relay').hidden = !!state.compare;
      $('leave').hidden = true;
      stats = false;
    }
    $('network').setAttribute('aria-pressed', String(stats));
    $('connection').hidden = !live || !stats;
    $('connect').hidden = live;
    $('peer').hidden = live ? step < 14 || !seated || state.phase !== 'live' : visitor;
    label('peer', live ? 'Spectator' : 'Open player 2');
    $('left').hidden = !live || (seated && focused && me !== 0);
    $('right').hidden = !live || (seated && focused && me !== 1);
  }
  $('focus').onclick = () => {
    focused = !focused;
    place();
    ui.focus();
  };
  $('network').onclick = () => {
    stats = !stats;
    place();
    ui.focus();
  };
  $('predict').onchange = () => ui.recalculate?.();
  $('lag').onchange = () => ui.focus();

  function lobby(data) {
    const queue = data.phase === 'queue';
    const room = data.phase === 'lobby';
    const me = data.seat;
    label('group', room ? 'Room ' + data.round : 'Multiplayer lab');
    label('title', queue ? 'Looking for a match' : room ? 'Ready to play?' : 'Find a duel');
    $('arrival').hidden = room || queue;
    $('votes').hidden = !room;
    if (room) {
      $('rule').value = data.rule;
      $('rule').disabled = me !== 0;
      label('ready', data.players[me].ready ? 'Unready' : 'Ready');
    }
    label(
      'prompt',
      room
        ? me === 0
          ? 'You set the rules. Changing them resets both votes.'
          : 'The first player sets the rules. Both players must confirm.'
        : queue
          ? 'Waiting in line · #' + data.place + '. Join from the other window with the same code.'
          : 'Use the same four-character code in both windows, or leave both blank for a public duel.',
    );
    for (const i of seats) {
      const player = data.players?.[i];
      const local = visitor ? 1 : 0;
      label('user' + i, player?.name ?? (i === local ? $('name').value : 'Challenger'));
      label(
        'status' + i,
        player
          ? player.ready
            ? 'Ready'
            : me === i
              ? 'You'
              : 'Deciding'
          : i === local
            ? 'You'
            : 'Open seat',
      );
      $('actor' + i).style.opacity = player || local === i ? 1 : 0.45;
      icon(
        'actor' + i,
        faces[i],
        player?.ready ? 'bliss' : player || local === i ? 'smug' : 'focus',
      );
    }
    const list = data.list ?? [];
    $('list').hidden = !list.length;
    $('list').replaceChildren(
      ...list.map((entry) => {
        const b = document.createElement('button');
        b.textContent = 'Watch ' + entry.names.join(' vs ') + ' · ' + entry.rule;
        b.onclick = () => ui.watch?.(entry.number);
        return b;
      }),
    );
    ui.notice('');
  }

  function restore(p, i) {
    const game = {
      ...p,
      grid: snap.unpack(p.grid),
      piece: snap.pose(p.piece),
      queue: p.next,
      backToBack: p.chain,
    };
    return {
      face: faces[state.source ?? i],
      human: true,
      game,
      placed: p.placed,
      pending: p.pending,
      stats: p.stats,
      useZone: state.rule === 'Zone',
      zone: { ...p.zone, bank: snap.unpack(p.zone.bank) },
    };
  }
  function present(data) {
    if (data.phase !== 'live') ui.armed = false;
    const first = data.boards && (!state?.boards || state.round !== data.round);
    if (first) {
      focused = data.seat >= 0 && innerWidth < 580;
      fx = theatre(2);
      stats = false;
      ui.focus();
      played = 0;
      label('events', 'No effects played yet');
    }
    if (!!data.review !== !!state?.review) fx = theatre(2);
    state = data;
    place();
    if (!data.boards) {
      baseline = board = [];
      lobby(data);
      return;
    }
    baseline = state.boards.map(restore);
    board = baseline.slice();
    if (state.seat >= 0) label('zone', baseline[state.seat].zone.quarters ? 'Release' : 'Zone');
  }
  function project(pending) {
    const me = state.seat;
    if (!baseline.length || me < 0) return;
    const seat = baseline[me],
      g = seat.game;
    board[me] = seat;
    canvases[me].dataset.predict = 'false';
    if (!pending.length || !$('predict').checked || !modules.predict) return;
    const view = modules.predict.predict(
      {
        grid: g.grid,
        piece: g.piece,
        hold: g.hold,
        canHold: g.canHold,
        next: g.queue,
        over: g.over,
        stopAtLock: !!(seat.pending.length || seat.zone.quarters),
      },
      pending,
    );
    if (view) {
      board[me] = { ...seat, game: { ...g, ...view, queue: view.next } };
      canvases[me].dataset.predict = String(view.grid !== g.grid || view.piece !== g.piece);
    }
  }
  function event(e) {
    if (!baseline.length) return;
    const i = e.hit.from;
    label('events', 'Last effect #' + e.id + ' · ' + ++played + ' played');
    handle(
      fx[i],
      { ...baseline[i], lastBurst: e.burst },
      e.hit,
      ui.sound,
      state.seat === i ? 0.88 : 0.45,
    );
  }
  function numbers(sent, pending) {
    if (!state?.boards) return;
    label('clock', state.tick);
    $('guess').hidden = step < 12 || state.seat < 0;
    label('tx', sent ?? '–');
    label('rx', state.last ?? '–');
    label('ack', state.ack ?? '–');
    const names = { ' ': 'Drop', ArrowDown: '↓', ArrowLeft: '←', ArrowUp: '↻', ArrowRight: '→' };
    const keys = pending.slice(0, 4).map((k) => names[k] ?? (k.startsWith('up:') ? 'Release' : k));
    label(
      'waiting',
      pending.length
        ? 'Waiting · ' + keys.join(' ') + ' ' + (pending.length > 4 ? '…' : '')
        : state.seat < 0
          ? 'Watching only'
          : step < 11
            ? 'Server view'
            : 'All inputs applied',
    );
  }

  function draw(t) {
    const dt = Math.min(80, t - (earlier ?? t));
    earlier = t;
    now += dt;
    const pref = ui.prefs();
    ui.sky(now, Math.max(...fx.map((f) => f.heat)), pref.still);
    if (board.length && state.boards) {
      const ended = state.phase === 'result';
      for (const [i, seat] of board.entries()) {
        animate(fx[i], seat.game, dt);
        if (canvases[i].hidden) continue;
        const name = state.players[i].name;
        const result = ended
          ? state.winner < 0
            ? 'Draw'
            : state.winner === i
              ? 'Winner'
              : 'Out'
          : '';
        drawSeat(
          canvases[i],
          seat,
          fx[i],
          state.ms,
          {
            ...pref,
            soap: state.compare || i === state.seat ? pref.soap : $('other').value === 'film',
          },
          {
            name,
            detail: state.review ? 'Tick ' + state.tick : null,
            color: i ? '#ffcf85' : '#85f6d4',
            result,
            hint:
              state.seat === i
                ? 'C hold · Space drop'
                : state.review
                  ? 'Replay'
                  : state.seat < 0
                    ? 'Spectating'
                    : 'Opponent',
          },
        );
      }
      relay($('relay'), { ms: state.ms, seats: board }, pref.still);
      const caption = state.winner < 0 ? 'Draw' : state.players[state.winner]?.name + ' won';
      const mine =
        state.seat < 0
          ? 'Watching'
          : state.players[state.seat].name + ' · ' + (state.seat ? 'right' : 'left');
      const detail =
        (ended ? caption : mine) +
        ' · ' +
        time(state.ms) +
        ' · ' +
        board.map((s) => s.stats.sent).join(' / ') +
        ' sent';
      ui.notice(
        state.label ?? state.away ?? (state.ending ? state.ending + ' · ' + detail : detail),
      );
    }
    ui.paint?.(t);
    animation = requestAnimationFrame(draw);
  }
  animation = requestAnimationFrame(draw);
  window.addEventListener('pagehide', () => cancelAnimationFrame(animation));
  return Object.assign(ui, {
    signal,
    present,
    project,
    event,
    numbers,
    delay,
    showBoth: () => {
      focused = false;
      place();
    },
  });
}
