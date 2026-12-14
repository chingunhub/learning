import { node, action } from './profiles.js';
import { el, on } from './wire.js';
import { label } from './netScreen.js';
import './talk.css';

const prompts = {
  invalid: 'Send 1–140 visible characters, with ordinary punctuation.',
  closed: 'This chat closed. Reopen it in the correct room.',
  muted: 'Your chat is muted in this league.',
};

// Message bodies are text or a known sticker. Never feed a player's
// message into the HTML parser, even in a classroom on your machine.
export function talk(api) {
  const panel = node('dialog', '', 'net-panel');
  panel.id = 'talk';
  panel.innerHTML = `<header><strong id="talk-title">Lobby</strong><button id="close-chat">Done</button></header>
    <div id="safety"></div>
    <div id="messages" tabindex="0" role="log" aria-label="Chat messages"></div>
    <div id="faces"></div>
    <form id="compose">
      <input id="line" type="text" maxlength="1024" autocomplete="off" placeholder="Message" aria-label="Message">
      <button id="post" class="primary">Send</button>
    </form>
    <div id="post-controls"></div>
    <div id="chat-note"><output id="response" role="status"></output><span id="len"></span></div>`;
  document.body.append(panel);
  const launcher = action('Chat', open);
  launcher.id = 'chat';
  launcher.hidden = true;
  el('setup').before(launcher);
  const sent = new Map();
  let chat = null,
    user = '',
    known = null,
    unread = 0;
  let history = '',
    hideHint = 0;
  const hint = (text) => label('response', text);
  function open() {
    if (!chat) return;
    unread = 0;
    label('chat', 'Chat');
    panel.showModal();
    el('messages').scrollTop = el('messages').scrollHeight;
    if (!el('line').disabled) el('line').focus();
    api.emit('chatOpen');
  }
  on('close-chat', () => panel.close());
  function count() {
    const n = Array.from(el('line').value.normalize('NFC').replace(/\s+/gu, ' ').trim()).length;
    label('len', n + ' / 140');
    el('len').classList.toggle('limit', n > 140);
  }
  el('line').oninput = count;
  count();

  function post(body) {
    if (!chat) return;
    const packet = { kind: 'chat', key: crypto.randomUUID(), scope: chat.scope, body };
    if (api.chat.dispatch) {
      api.chat.dispatch(packet);
      return;
    }
    if (api.send(packet)) sent.set(packet.key, body);
  }
  function clear(body) {
    if (body.type === 'text' && body.text === el('line').value) {
      el('line').value = '';
      count();
      if (panel.open) el('line').focus();
    }
  }
  function response(packet) {
    clearTimeout(hideHint);
    if (packet.status === 'wait') {
      hint('Slow down. Try in ' + Math.ceil(packet.wait / 100) / 10 + 's.');
      hideHint = setTimeout(() => hint('Ready to send.'), packet.wait);
    } else
      hint(
        packet.status === 'saved' ? 'Sent.' : (prompts[packet.status] ?? 'Message was not sent.'),
      );
  }
  api.chat = { panel, open, post, hint, clear, response };
  el('compose').onsubmit = (e) => {
    e.preventDefault();
    if (!el('post').disabled) post({ type: 'text', text: el('line').value });
  };
  function render(data) {
    const next = data.chat;
    launcher.hidden = !next;
    if (!next && !chat) return;
    if (!next || next.scope !== chat?.scope || user !== data.me?.name) {
      if (panel.open) panel.close();
      user = data.me?.name ?? '';
      api.emit('channel');
      sent.clear();
      known = null;
      unread = 0;
      history = '';
      el('line').value = '';
      count();
      el('messages').replaceChildren();
      hint('Only signed-in players here can chat.');
      clearTimeout(hideHint);
    }
    chat = next;
    if (!chat) return;
    label('talk-title', chat.place + ' chat');
    const { messages } = chat;
    const mark = messages.at(-1)?.id;
    if (known !== null && mark && mark !== known && !panel.open && messages.at(-1).from !== user)
      unread++;
    known = mark ?? '';
    label('chat', unread ? 'Chat · ' + Math.min(99, unread) : 'Chat');
    const fingerprint = JSON.stringify(messages.map((m) => m.id));
    if (fingerprint === history) return;
    history = fingerprint;
    const area = el('messages');
    const end = area.scrollHeight - area.scrollTop - area.clientHeight < 36;
    const lines = document.createDocumentFragment();
    if (!messages.length) lines.append(node('p', 'Start a conversation in ' + chat.place + '.'));
    for (const line of messages) {
      const mine = line.from === user;
      const row = node('article', '', mine ? 'mine' : 'other');
      const who = node('div', '', 'by');
      who.append(node('b', mine ? 'You' : line.from));
      api.emit('byline', who, line, mine);
      row.append(who);
      if (line.body.type === 'text') {
        const phrase = node('span', line.body.text);
        phrase.dir = 'auto';
        row.append(phrase);
      } else api.emit('renderBody', row, line.body);
      lines.append(row);
    }
    area.replaceChildren(lines);
    if (end || messages.at(-1)?.from === user) area.scrollTop = area.scrollHeight;
  }
  return {
    view: render,
    packet(data) {
      if (data.kind !== 'posted') return false;
      if (api.chat.receipt) api.chat.receipt(data);
      else {
        const body = sent.get(data.key);
        if (body && data.status === 'saved') clear(body);
        sent.delete(data.key);
        response(data);
      }
      return true;
    },
    dispose() {
      clearTimeout(hideHint);
    },
  };
}
