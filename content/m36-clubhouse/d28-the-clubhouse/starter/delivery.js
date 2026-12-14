import { el } from './wire.js';

// This switch drops a receipt in the browser, never a real message. Retry
// with the original request key and watch how many entries are displayed.
export function delivery(api) {
  const panel = el('post-controls');
  panel.innerHTML = `<label><input type="checkbox" id="lose"> Miss a receipt</label>
    <button id="repeat-post" hidden>Retry same post</button>
    <span id="attempts"></span>`;
  const repeat = el('repeat-post');
  let pending = null,
    count = 0,
    wait = 0;
  const chat = api.chat;
  function send() {
    if (!pending) return;
    if (api.send(pending)) {
      el('attempts').textContent = 'Attempt ' + ++count;
      repeat.hidden = true;
      chat.hint('Waiting for a receipt…');
      clearTimeout(wait);
      wait = setTimeout(() => {
        if (pending) {
          repeat.hidden = false;
          chat.hint('No receipt yet. Retry with the same ID.');
        }
      }, 1400);
    } else {
      repeat.hidden = false;
      chat.hint('Not connected.');
    }
  }
  function clear() {
    clearTimeout(wait);
    repeat.hidden = true;
    pending = null;
    count = 0;
  }
  repeat.onclick = send;
  chat.dispatch = (packet) => {
    if (pending) {
      chat.hint('Finish the previous post first.');
      return;
    }
    pending = packet;
    send();
  };
  chat.receipt = (packet) => {
    if (!pending || packet.key !== pending.key) return;
    if (el('lose').checked && packet.status === 'saved') {
      el('lose').checked = false;
      repeat.hidden = false;
      clearTimeout(wait);
      chat.hint('Receipt skipped. Try again with the same ID.');
      return;
    }
    if (packet.status === 'saved') chat.clear(pending.body);
    chat.response(packet);
    clear();
  };
  return {
    channel() {
      clear();
      el('attempts').textContent = '';
      el('lose').checked = false;
    },
    dispose: clear,
  };
}
