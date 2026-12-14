import { el } from './wire.js';
import { node, action } from './profiles.js';

export function safetyDesk(api) {
  const area = node('div');
  area.id = 'control-room';
  el('people').before(area);
  let history = '';
  function event(kind, info) {
    api.send({ kind, ...info });
  }
  function render(data) {
    const s = data.safety;
    const mark = JSON.stringify(s);
    if (mark === history) return;
    history = mark;
    area.replaceChildren();
    el('safety').replaceChildren();
    if (!s) return;
    api.profile.refresh();
    const messages = s.muted
      ? 'Chat muted. You can still read messages.'
      : s.local
        ? 'Local host · Open League to review reports.'
        : 'Report a post to save it for the local host.';
    el('safety').append(node('span', messages));
    el('line').disabled = el('post').disabled = s.muted;
    if (!s.local) return;
    area.append(node('b', 'Local host · ' + s.reports.length + ' to review'));
    for (const row of s.reports) {
      const box = node('div');
      const body = row.body.type === 'text' ? row.body.text : 'Sticker · ' + row.body.id;
      const text = node('span', row.by + ' reported ' + row.from + ' · ' + body);
      const review = (choice) => event('resolve', { id: row.id, choice });
      box.append(
        text,
        action('Dismiss', () => review('dismiss')),
        action('Mute', () => review('mute')),
      );
      area.append(box);
    }
    for (const name of s.restricted) {
      const box = node('div');
      box.append(
        node('span', name + ' · muted'),
        action('Unmute', () => event('restoreVoice', { name })),
      );
      area.append(box);
    }
  }
  return {
    view: render,
    person(row, p, data) {
      if (!data.safety || p.name === data.me?.name) return;
      const on = !data.safety.own.includes(p.name);
      row.append(action(on ? 'Block' : 'Unblock', () => event('block', { name: p.name, on })));
    },
    byline(row, post, mine) {
      if (!mine) row.append(action('Report', () => event('report', { id: post.id })));
    },
    packet(data) {
      if (data.kind !== 'action') return false;
      if (api.chat.panel.open) api.chat.hint(data.text);
      else api.profile.status(data.text);
      return true;
    },
  };
}
