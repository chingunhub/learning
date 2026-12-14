import { el, on } from './wire.js';
import { label } from './netScreen.js';
import './return.css';

// The example holds a short-lived seat in this window. No passwords,
// no tickets in links and no session material in the public game pictures.
export function returnTrip(api) {
  const { step } = api;
  const automatic = step >= 17;
  const q = new URL(location.href).searchParams;
  const slot = 'seat:' + (q.get('v') || 'standalone') + ':' + (q.get('player') || 'first');
  let ticket = null,
    restoring = false,
    back = false,
    lostAt = 0,
    failures = 0,
    tries = 0;
  let detail = '',
    status = '';
  try {
    ticket = sessionStorage.getItem(slot);
  } catch {}
  function store(value) {
    ticket = value;
    try {
      if (value) sessionStorage.setItem(slot, value);
      else sessionStorage.removeItem(slot);
    } catch {}
  }
  const row = document.createElement('div');
  row.id = 'returning';
  row.hidden = true;
  row.innerHTML = `<b id="elapsed"></b><span id="reconnect-status"></span>
    <div><button id="restore" class="primary">Reclaim seat</button>
    <button id="forget">Give up seat</button></div>`;
  el('home').insertBefore(row, el('players'));
  el('recovery').innerHTML = `<button id="cut">Cut link</button>
    <label id="automatic"><input id="retry" type="checkbox" checked> Auto return</label>
    <label id="rejections">Fail first <select id="reject" aria-label="Missed attempts"><option>0</option><option>1</option><option>2</option><option>4</option></select></label>
    <span id="recovered"></span>`;
  el('automatic').hidden = el('rejections').hidden = !automatic;
  const clock = api.parts.retry?.retries(setTimeout, clearTimeout, () => {
    if (!back || !ticket) return;
    tries++;
    if (failures > 0) {
      failures--;
      schedule();
    } else connect();
  });
  function schedule() {
    if (performance.now() - lostAt >= 8000) {
      status = 'Try once more to check with the server.';
      return;
    }
    const delay = clock?.retry();
    if (delay !== false && delay !== undefined)
      status = (tries ? 'Attempt ' + tries + ' missed. ' : '') + 'Retry in ' + delay + ' ms.';
  }
  function connect() {
    if (restoring) return;
    restoring = true;
    status = 'Contacting the server…';
    api.connect();
  }
  function abandon() {
    clock?.reset();
    store(null);
    row.hidden = true;
    back = restoring = false;
    api.present({ kind: 'state', phase: 'idle' });
    api.tell('The server will release the old seat.');
  }
  function offer() {
    if (!back) return;
    const seconds = Math.ceil(Math.max(0, 8000 - performance.now() + lostAt) / 1000);
    label('elapsed', seconds ? 'Return in about ' + seconds + 's' : 'Seat may have expired');
    label('reconnect-status', status);
    el('restore').disabled = el('forget').disabled = restoring;
    el('arrival').hidden = el('players').hidden = el('prompt').hidden = el('connect').hidden = true;
    el('peer').hidden = true;
    label('title', 'Connection lost');
    row.hidden = false;
  }
  on('restore', () => {
    clock?.reset();
    api.ui.enable();
    connect();
    offer();
  });
  on('forget', abandon);
  on('cut', () => {
    failures = Number(el('reject').value);
    tries = 0;
    api.cut();
  });
  return {
    mounted() {
      if (!ticket) return;
      lostAt = performance.now();
      back = true;
      connect();
      offer();
    },
    open() {
      if (!ticket) return;
      restoring = true;
      api.send({ kind: 'resume', ticket });
    },
    packet(data) {
      if (data.kind === 'pass') {
        store(data.ticket);
        return true;
      }
      if (data.kind === 'return') {
        clock?.reset();
        restoring = back = false;
        row.hidden = true;
        store(null);
        if (!data.ok) {
          detail = 'No seat to reclaim. Start a new search.';
          api.present({ kind: 'state', phase: 'idle' });
        } else {
          detail = 'Rejoined' + (tries ? ' on attempt ' + tries : '') + '.';
          api.emit('resumed');
        }
        return true;
      }
      // A new socket may see its first idle picture before it hears back.
      return restoring && data.kind === 'state';
    },
    view(state) {
      el('recovery').hidden = step < 16 || state.seat < 0 || state.phase !== 'live';
      if (back) {
        offer();
        return;
      }
      el('players').hidden = el('prompt').hidden = false;
      if (state.away) label('prompt', state.away);
      if (api.online() && ['idle', 'queue', 'result'].includes(state.phase)) store(null);
      if (state.phase === 'queue') detail = '';
      if (state.phase === 'idle' && detail) api.tell(detail);
      label('recovered', detail);
    },
    lost(note, local) {
      if (!ticket) return false;
      if (!back) lostAt = performance.now();
      back = true;
      restoring = false;
      status = step < 16 ? 'Your seat is being held.' : 'The match clock is still running.';
      api.present({ kind: 'state', phase: 'idle' });
      if (!local && automatic && el('retry').checked) schedule();
      offer();
      return true;
    },
    pulse: offer,
    dispose() {
      clock?.reset();
    },
  };
}
