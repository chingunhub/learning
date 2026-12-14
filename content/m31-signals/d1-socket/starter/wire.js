// Browser support shared by the multiplayer lab. Only local preview traffic
// is delayed. The Node server's clocks keep running even if both tabs are slow.
export const visitor = new URL(location.href).searchParams.get('player') === '2';
export const el = (id) => document.getElementById(id);
export const on = (id, action) => {
  el(id).onclick = action;
};

export function peerUrl(player = 2) {
  const url = new URL(location.href);
  url.searchParams.set('player', String(player));
  return url.href;
}
export function openPeer(player = 2) {
  window.open(peerUrl(player), '_blank', 'noopener,width=820,height=820');
}
export function url() {
  if (!location.host)
    throw Error('Start the local game with npm run serve. Open the printed address.');
  const version = new URL(location.href).searchParams.get('v') || 'standalone';
  return (
    (location.protocol === 'https:' ? 'wss' : 'ws') + '://' + location.host + '/wire/' + version
  );
}

// Node log output travels on a separate binary channel. Only game text
// should reach a student's message event. No credentials ever go here.
export class ClassroomSocket extends WebSocket {
  constructor(address) {
    super(address);
    this.binaryType = 'arraybuffer';
    this.addEventListener('message', (event) => {
      if (typeof event.data === 'string') return;
      event.stopImmediatePropagation();
      const line = new TextDecoder().decode(event.data);
      if (line.startsWith('Server stopped.')) console.error(line);
      else console.log('[Server]', line);
    });
  }
}

// Keep delivery order even if the delay slider drops from 400 to 0 halfway.
function queue(lag) {
  let due = 0;
  const jobs = new Set();
  function post(f) {
    const now = performance.now();
    const at = Math.max(due, now + lag());
    due = at;
    if (!jobs.size && at <= now) {
      f();
      return;
    }
    const job = setTimeout(
      () => {
        jobs.delete(job);
        f();
      },
      Math.max(0, at - now),
    );
    jobs.add(job);
  }
  function cancel() {
    for (const job of jobs) clearTimeout(job);
    jobs.clear();
  }
  return { post, cancel };
}

export function cable(make, hooks, delay = () => 0) {
  const up = queue(delay),
    down = queue(delay);
  let stopped = false;
  function clear() {
    stopped = true;
    up.cancel();
    down.cancel();
  }
  const wire = make(
    url(),
    {
      open: () => hooks.open?.(),
      text: (line) => down.post(() => hooks.text?.(line)),
      error: () => hooks.error?.(),
      close: (code, note) => {
        clear();
        hooks.close?.(code, note);
      },
    },
    ClassroomSocket,
  );
  function send(text) {
    if (stopped || !wire) return false;
    up.post(() => {
      if (!wire.send(text)) hooks.busy?.();
    });
    return true;
  }
  function close() {
    clear();
    wire?.close();
  }
  return { send, close };
}
