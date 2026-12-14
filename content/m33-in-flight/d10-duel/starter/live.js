// Provided window controls. Presses become packets, never local score edits.
// Open the second player from this build so the two clients share a server.
import { screen, label } from './netScreen.js';
import { el, on, cable } from './wire.js';

export function boot(step, parts, install = []) {
  const ui = screen(step, parts);
  const features = [];
  let wire = null,
    online = false,
    generation = 0,
    enter = null;
  let latest = { kind: 'state', phase: 'idle' },
    outbox,
    serial = 0;
  let receive = parts.feedback?.receiver();
  ui.armed = false;
  function send(data) {
    return !!(online && wire?.send(JSON.stringify(data)));
  }
  function emit(key, ...args) {
    for (const feature of features) feature[key]?.(...args);
  }
  const api = {
    step,
    ui,
    parts,
    send,
    emit,
    connect,
    disconnect,
    state: () => latest,
    online: () => online,
    cut: () => wire?.close(),
    present,
    tell: (line) => ui.notice(line),
  };
  for (const init of install) features.push(init(api));

  function update() {
    const pending = outbox?.pending() ?? [];
    ui.project(pending);
    ui.numbers(latest.seat < 0 ? null : serial, pending);
  }
  ui.recalculate = update;
  function present(data) {
    const fresh = !!data.boards && (!latest.boards || data.round !== latest.round);
    if (fresh) {
      serial = data.last ?? 0;
      receive = parts.feedback?.receiver();
      if (parts.uplink && data.seat >= 0) outbox = parts.uplink.uplink(data.round, serial);
    }
    if (!data.boards) {
      serial = 0;
      outbox = null;
    }
    if (data.phase === 'result') outbox = null;
    latest = data;
    ui.present(data);
    outbox?.update(data);
    if (data.events) receive?.(data.round, data.events, ui.event, fresh && data.tick > 1);
    update();
    emit('view', data);
  }

  function disconnected(note, local) {
    generation++;
    online = false;
    wire = null;
    enter = null;
    ui.signal(false, false);
    if (features.some((f) => f.lost?.(note, local))) return;
    receive = parts.feedback?.receiver();
    present({ kind: 'state', phase: 'idle' });
    ui.notice(note);
  }
  function disconnect() {
    wire?.close();
    disconnected('Disconnected.', true);
  }
  function connect() {
    if (wire) return;
    ui.signal(false, true);
    const rev = ++generation;
    try {
      wire = cable(
        parts.link.link,
        {
          open() {
            if (rev !== generation) return;
            online = true;
            ui.signal(true, false);
            emit('open');
            if (enter) send(enter);
            enter = null;
          },
          text(line) {
            if (rev !== generation) return;
            const data = JSON.parse(line);
            if (features.some((f) => f.packet?.(data) === true)) return;
            if (data.kind === 'state') present(data);
            if (data.kind === 'refused') emit('refused', data);
            if (data.kind === 'notice') ui.notice(data.message);
          },
          close(code, reason) {
            if (rev === generation)
              disconnected(
                reason || 'Connection closed. Reconnect or restart the preview (' + code + ').',
                false,
              );
          },
          busy() {
            if (!outbox) ui.notice('Message refused. Try reconnecting.');
          },
        },
        ui.delay,
      );
    } catch (e) {
      disconnected(e.message, true);
    }
  }
  ui.watch = (number) => {
    ui.enable();
    send({ kind: 'watch', number });
  };
  on('connect', () => (wire ? disconnect() : connect()));
  el('arrival').onsubmit = (e) => {
    e.preventDefault();
    const request = parts.protocol.decode(
      JSON.stringify({
        kind: 'join',
        name: el('name').value,
        code: el('code').value,
      }),
    );
    if (!request) {
      label(
        'prompt',
        'Use 2–14 letters, digits or underscores. Leave the code blank or use four letters or digits.',
      );
      return;
    }
    if (features.some((f) => f.join?.(request) === false)) return;
    ui.enable();
    if (online) send(request);
    else {
      enter = request;
      connect();
    }
  };
  on('ready', () => {
    if (latest.phase !== 'lobby') return;
    ui.enable();
    send({ kind: 'ready', value: !latest.players[latest.seat].ready });
  });
  el('rule').onchange = () => send({ kind: 'rule', value: el('rule').value });
  on('leave', () => {
    if (latest.phase === 'live' && latest.seat >= 0 && !ui.armed) {
      ui.armed = true;
      label('leave', step >= 16 ? 'Confirm concede' : 'Confirm leave');
      setTimeout(() => {
        if (ui.armed) {
          ui.armed = false;
          label('leave', step >= 16 ? 'Concede' : 'Leave match');
        }
      }, 2300);
      return;
    }
    ui.armed = false;
    if (!online) {
      disconnect();
      return;
    }
    send({ kind: 'leave' });
  });

  function key(value) {
    if (
      !online ||
      latest.phase !== 'live' ||
      latest.seat < 0 ||
      !parts.protocol.keys.includes(value)
    )
      return;
    if (outbox) {
      if (outbox.press(value)) {
        serial++;
        outbox.flush(performance.now(), send);
      } else if (value.startsWith('up:')) {
        // A full local queue must never leave a direction stuck on the server.
        wire.close();
      }
    } else {
      send({ kind: 'input', round: latest.round, key: value, seq: ++serial });
    }
    update();
  }
  ui.press = (value) => key(value === 'Shift' ? 'c' : value);
  ui.release = (value) => key('up:' + value);
  const pulse = setInterval(() => {
    if (latest.phase === 'live' && online) outbox?.flush(performance.now(), send);
    emit('pulse', performance.now());
  }, 90);
  ui.close = () => {
    clearInterval(pulse);
    generation++;
    wire?.close();
    emit('dispose');
  };
  ui.signal(false, false);
  present(latest);
  emit('mounted');
  if (step >= 14 && new URL(location.href).searchParams.get('player') === '3') connect();
}
